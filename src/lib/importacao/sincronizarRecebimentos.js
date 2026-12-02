import { lerRecebimentosDaPlanilha } from "./googleSheetsAcademico";
import { importarRecebimentos } from "./recebimentos";
import { automatizarCadastros } from "./automatizarCadastros";
import { tentarEspelharBase } from "./espelharBase";
import { sincronizarCatalogo } from "./sincronizarCatalogo";

export async function sincronizarRecebimentos(prisma) {
  const abas = await lerRecebimentosDaPlanilha();
  const fonte = process.env.GOOGLE_SHEETS_ACADEMICO_ID;
  const catalogo = await sincronizarCatalogo(prisma, abas);
  const recebimentos = await importarRecebimentos(prisma, fonte, abas);
  const empresas = await automatizarCadastros(prisma, fonte, "EMPRESA");
  const alunos = await automatizarCadastros(prisma, fonte, "ALUNO");
  const espelho = await tentarEspelharBase(prisma);
  const restantes = alunos.restantes + empresas.restantes;
  const falhas = alunos.falhas + empresas.falhas;
  const pendencias = [];
  if (restantes) {
    pendencias.push(
      falhas
        ? `${restantes} envio(s) na fila. Houve falhas de processamento neste ciclo. Tente sincronizar novamente.`
        : `${restantes} envio(s) na fila. O processamento continua no próximo ciclo.`,
    );
  }
  if (recebimentos.alterados) {
    pendencias.push(
      `${recebimentos.alterados} resposta(s) editada(s) após o recebimento. Envie uma nova resposta para aplicar a correção.`,
    );
  }
  if (catalogo.invalidos) {
    pendencias.push(
      `${catalogo.invalidos} problema(s) no catálogo. Confira as abas Cursos e Turmas da planilha.`,
    );
  }
  if (espelho.falha) pendencias.push(espelho.mensagem);
  return { ...recebimentos, catalogo, alunos, empresas, espelho, pendencias };
}
