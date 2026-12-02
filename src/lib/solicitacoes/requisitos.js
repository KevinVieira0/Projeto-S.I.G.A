import { calcularIdade } from "@/lib/alunos/dadosPessoais";
import { dataCivil } from "@/lib/dashboard/solicitacoesResumo";
import {
  parseCivilDate,
  todayInSaoPaulo,
} from "@/lib/validations/solicitacaoSchema";

export const normalizar = (valor) =>
  String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

export function idadeAluno(aluno, hoje = todayInSaoPaulo()) {
  if (aluno.dataNascimento) {
    const nascimento = dataCivil(aluno.dataNascimento);
    if (!nascimento || !parseCivilDate(nascimento) || nascimento > hoje)
      return null;
    return calcularIdade(nascimento, hoje);
  }
  return Number.isInteger(aluno.idade) && aluno.idade >= 0 ? aluno.idade : null;
}

function criterio(chave, rotulo, esperado, informado, compativel) {
  return {
    chave,
    rotulo,
    esperado,
    informado,
    estado:
      informado == null
        ? "NAO_INFORMADO"
        : compativel
          ? "ATENDIDO"
          : "INCOMPATIVEL",
  };
}

export function avaliarCompatibilidade(solicitacao, matricula, idade) {
  const criterios = [];
  const cursoSolicitado = solicitacao.cursos?.trim();
  const curso = matricula.turma?.curso?.nome?.trim() || null;
  if (cursoSolicitado) {
    criterios.push(
      criterio(
        "curso",
        "Curso",
        cursoSolicitado,
        curso,
        normalizar(curso) === normalizar(cursoSolicitado),
      ),
    );
  }

  const { idadeMinima, idadeMaxima } = solicitacao;
  let distanciaFaixaEtaria = null;
  if (
    Number.isInteger(idadeMinima) &&
    Number.isInteger(idadeMaxima) &&
    idadeMinima >= 0 &&
    idadeMinima <= idadeMaxima
  ) {
    if (idade != null) {
      const limiteProximo = Math.min(Math.max(idade, idadeMinima), idadeMaxima);
      distanciaFaixaEtaria = idade - limiteProximo;
    }
    criterios.push(
      criterio(
        "idade",
        "Faixa etária",
        `${idadeMinima} a ${idadeMaxima} anos`,
        idade == null ? null : `${idade} anos`,
        distanciaFaixaEtaria === 0,
      ),
    );
  }

  const sexo = normalizar(solicitacao.sexo);
  if (["masculino", "feminino"].includes(sexo)) {
    const genero = matricula.aluno.genero?.trim() || null;
    const generoNormalizado = normalizar(genero);
    const informado = ["nao informado", "prefiro nao informar"].includes(
      generoNormalizado,
    )
      ? null
      : genero;
    criterios.push(
      criterio(
        "genero",
        "Gênero",
        sexo === "feminino" ? "Feminino" : "Masculino",
        informado,
        generoNormalizado === sexo,
      ),
    );
  }

  const atendidas = criterios.filter(
    ({ estado }) => estado === "ATENDIDO",
  ).length;
  const total = criterios.length;
  return {
    criterios,
    atendidas,
    total,
    distanciaFaixaEtaria,
    percentual: total ? Math.round((100 * atendidas) / total) : null,
  };
}
