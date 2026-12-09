import { NextResponse } from "next/server";
import { authorize } from "@/lib/auth/authorize";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(requisicao) {
  try {
    const { error } = await authorize(requisicao, "admin");
    if (error) return error;
    const solicitacoes = await prisma.solicitacao.findMany({
      where: { ativa: true },
      select: { id: true },
      orderBy: { id: "asc" },
    });
    return NextResponse.json(
      { ids: solicitacoes.map(({ id }) => id) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      {
        mensagem: "Não foi possível consultar as notificações de solicitações.",
      },
      { status: 500 },
    );
  }
}
