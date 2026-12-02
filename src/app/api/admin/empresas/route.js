import { NextResponse } from "next/server";
import { z } from "zod";
import { authorize } from "@/lib/auth/authorize";
import { prisma } from "@/lib/prisma";
import { criarEmpresa } from "@/lib/empresas/gestao";
import { tentarEspelharBase } from "@/lib/importacao/espelharBase";
import {
  colunasDaTabelaDeEmpresas,
  filtrarEmpresasDaTabela,
  filtroTabelaEmpresasSchema,
  ordenarEmpresasDaTabela,
  rotuloContribuinte,
  tamanhosPaginaEmpresas,
} from "@/lib/empresas/filtrosTabela";
import { formatosDeTabela, gerarArquivoTabela } from "@/lib/tabelas/exportar";
import { todayInSaoPaulo } from "@/lib/validations/solicitacaoSchema";

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export async function POST(requisicao) {
  const { error, session } = await authorize(requisicao, "admin");
  if (error) return error;
  try {
    const empresa = await criarEmpresa(
      prisma,
      session.dados.id,
      await requisicao.json(),
    );
    return NextResponse.json(
      { empresa, espelho: await tentarEspelharBase(prisma) },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (erro) {
    const jsonInvalido = erro instanceof SyntaxError;
    return NextResponse.json(
      {
        mensagem: erro.status
          ? erro.message
          : jsonInvalido
            ? "JSON inválido."
            : "Não foi possível cadastrar a empresa.",
      },
      { status: erro.status || (jsonInvalido ? 400 : 500) },
    );
  }
}

const consultaEmpresasSchema = filtroTabelaEmpresasSchema
  .extend({
    pagina: z.coerce.number().int().min(1).max(1_000_000).default(1),
    tamanhoPagina: z.coerce
      .number()
      .refine((valor) => tamanhosPaginaEmpresas.includes(valor))
      .default(25),
    exportar: z.enum(formatosDeTabela).optional(),
  })
  .strip();

const camposTabela = Object.fromEntries(
  colunasDaTabelaDeEmpresas.map(({ key }) => [key, true]),
);

export async function GET(requisicao) {
  const { error: erroCapturado } = await authorize(requisicao, "admin");
  if (erroCapturado) return erroCapturado;
  const parametros = Object.fromEntries(new URL(requisicao.url).searchParams);
  const consulta = consultaEmpresasSchema.safeParse({
    ...parametros,
    status: parametros.status || undefined,
    pagina: parametros.pagina || undefined,
  });
  if (!consulta.success) {
    return NextResponse.json(
      { mensagem: "Filtros inválidos." },
      { status: 400 },
    );
  }

  const { pagina, tamanhoPagina, exportar, ...filtro } = consulta.data;
  const where = filtrarEmpresasDaTabela(filtro);
  const orderBy = ordenarEmpresasDaTabela(filtro);
  try {
    if (exportar) {
      const empresas = await prisma.empresa.findMany({
        where,
        orderBy,
        select: camposTabela,
      });
      const linhas = empresas.map((empresa) => ({
        ...empresa,
        contribuinte: rotuloContribuinte(empresa.contribuinte),
        ativa: empresa.ativa ? "Ativa" : "Inativa",
      }));
      const colunas = colunasDaTabelaDeEmpresas.map(({ key, label }) => [
        label,
        key,
      ]);
      const { conteudo, tipo } = gerarArquivoTabela(
        exportar,
        colunas,
        linhas,
        "Empresas",
      );
      return new NextResponse(conteudo, {
        headers: {
          "Cache-Control": "no-store",
          "Content-Type": tipo,
          "Content-Disposition": `attachment; filename="empresas-siga-${todayInSaoPaulo()}.${exportar}"`,
        },
      });
    }

    const [total, itens] = await prisma.$transaction(
      [
        prisma.empresa.count({ where }),
        prisma.empresa.findMany({
          where,
          orderBy,
          skip: (pagina - 1) * tamanhoPagina,
          take: tamanhoPagina,
          select: {
            id: true,
            ...camposTabela,
            autorizada: true,
            atualizadoEm: true,
          },
        }),
      ],
      { isolationLevel: "RepeatableRead" },
    );
    return NextResponse.json(
      { itens, total, pagina, tamanhoPagina },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      {
        mensagem: exportar
          ? "Não foi possível exportar as empresas."
          : "Não foi possível carregar as empresas.",
      },
      { status: 500 },
    );
  }
}
