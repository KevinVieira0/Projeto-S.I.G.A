import { z } from "zod";
import { authorize } from "@/lib/auth/authorize";
import { prisma } from "@/lib/prisma";
import {
  conferirIdEmpresa,
  ErroGestaoEmpresa,
  redefinirSenhaEmpresa,
  registrarSenhaAtual,
} from "@/lib/empresas/gestao";
import { lerCredencial } from "@/lib/empresas/credenciais";
import { erroEmpresa, jsonEmpresa } from "@/lib/empresas/respostas";

export const runtime = "nodejs";

const operacaoSchema = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("consultar") }).strict(),
  z
    .object({
      acao: z.literal("registrar"),
      senha: z
        .string()
        .min(1)
        .refine((senha) => Buffer.byteLength(senha, "utf8") <= 72),
      versao: z.string().datetime(),
    })
    .strict(),
]);

function conferirExistencia(estado) {
  if (estado === "inexistente")
    throw new ErroGestaoEmpresa("Empresa não encontrada.", 404);
}

export async function POST(requisicao, { params }) {
  try {
    const { error, session } = await authorize(requisicao, "admin");
    if (error) return error;
    const { id } = await params;
    conferirIdEmpresa(id);
    const operacao = operacaoSchema.safeParse(await requisicao.json());
    if (!operacao.success)
      throw new ErroGestaoEmpresa("Dados de credenciais inválidos.");
    if (operacao.data.acao === "registrar") {
      return jsonEmpresa(
        await registrarSenhaAtual(prisma, session.dados.id, id, operacao.data),
      );
    }
    const { estado, senha } = await lerCredencial(prisma, id, true);
    conferirExistencia(estado);
    if (estado === "disponivel") return jsonEmpresa({ senha });
    if (estado === "indisponivel")
      return jsonEmpresa(
        {
          estado,
          mensagem: "A consulta de senhas está indisponível neste ambiente.",
        },
        503,
      );
    return jsonEmpresa(
      { estado, mensagem: "Registre a senha atual para poder consultá-la." },
      409,
    );
  } catch (falha) {
    return erroEmpresa(falha);
  }
}

export async function PATCH(requisicao, { params }) {
  try {
    const { error, session } = await authorize(requisicao, "admin");
    if (error) return error;
    const { id } = await params;
    const credenciais = await redefinirSenhaEmpresa(
      prisma,
      session.dados.id,
      id,
      await requisicao.json(),
    );
    return jsonEmpresa(credenciais);
  } catch (falha) {
    return erroEmpresa(falha);
  }
}
