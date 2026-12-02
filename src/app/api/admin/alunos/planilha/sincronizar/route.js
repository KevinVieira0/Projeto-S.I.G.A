import { authorize } from "@/lib/auth/authorize";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sincronizarRecebimentos } from "@/lib/importacao/sincronizarRecebimentos";
import { ErroFonteAcademica } from "@/lib/importacao/googleSheetsAcademico";
import { ErroRecebimento } from "@/lib/importacao/recebimentos";
import { mensagemErroGoogle } from "@/lib/importacao/autenticacaoGoogle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(requisicao) {
  const { error: erroCapturado } = await authorize(requisicao, "admin");

  if (erroCapturado) return erroCapturado;

  if (process.env.GOOGLE_SHEETS_RECEBIMENTOS_AUTO !== "true") {
    return NextResponse.json(
      {
        mensagem: "Integração automática desativada neste ambiente.",
        desativada: true,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const recebimentos = await sincronizarRecebimentos(prisma);

    return NextResponse.json(
      {
        mensagem: recebimentos.pendencias.length
          ? "Sincronização com pendências."
          : recebimentos.espelho.desativado
            ? "Cadastros processados; espelhamento desativado neste ambiente."
            : "Alunos e empresas processados automaticamente; planilha atualizada com os dados do sistema.",
        recebimentos,
      },
      {
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error) {
    console.error("[SINCRONIZACAO] Falha:", {
      nome: error?.name,
      codigo: error?.code,
      status: error?.response?.status,
    });

    return NextResponse.json(
      {
        mensagem:
          mensagemErroGoogle(error) ||
          (error instanceof ErroFonteAcademica ||
          error instanceof ErroRecebimento
            ? error.message
            : "Não foi possível sincronizar os cadastros. Confira o catálogo e a conexão com o banco."),
      },
      { status: 502 },
    );
  }
}
