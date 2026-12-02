import { z } from "zod";

const situacoes = {
  todos: {},
  ativas: { ativa: true },
  autorizadas: { ativa: true, autorizada: true },
  aguardando: { ativa: true, autorizada: false },
  inativas: { ativa: false },
};

export const colunasDaTabelaDeEmpresas = [
  { key: "razaoSocial", label: "Razão social", alwaysVisible: true },
  { key: "nomeFantasia", label: "Nome fantasia" },
  { key: "cnpj", label: "CNPJ" },
  { key: "email", label: "E-mail" },
  { key: "telefone", label: "Telefone" },
  { key: "contribuinte", label: "Contribuinte" },
  { key: "ativa", label: "Situação cadastral", filtro: "status" },
];

export const opcoesContribuinte = [
  { valor: "sim", rotulo: "Sim" },
  { valor: "nao", rotulo: "Não" },
  { valor: "nao-informado", rotulo: "Não informado" },
];

export const tamanhosPaginaEmpresas = [5, 10, 25, 50];

const colunasTexto = colunasDaTabelaDeEmpresas.filter(
  ({ key }) => key !== "ativa" && key !== "contribuinte",
);
const filtroTexto = z.string().trim().max(150).default("");
export const filtroTabelaEmpresasSchema = z
  .object({
    ...Object.fromEntries(colunasTexto.map(({ key }) => [key, filtroTexto])),
    busca: filtroTexto,
    status: z.enum(Object.keys(situacoes)).default("todos"),
    contribuinte: z
      .enum(["todos", ...opcoesContribuinte.map(({ valor }) => valor)])
      .default("todos"),
    ordenarPor: z
      .enum(colunasDaTabelaDeEmpresas.map(({ key }) => key))
      .default("razaoSocial"),
    direcao: z.enum(["asc", "desc"]).default("asc"),
  })
  .strict();

function buscarTexto(campo, termo) {
  const documental = campo === "cnpj" && /^[\d+().\s/-]+$/.test(termo);
  const valor = documental ? termo.replace(/\D/g, "") || termo : termo;
  return { contains: valor.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" };
}

export function filtrarEmpresasDaTabela(filtro) {
  const where = { ...situacoes[filtro.status] };
  const contribuicao = { sim: true, nao: false, "nao-informado": null };
  if (filtro.contribuinte !== "todos")
    where.contribuinte = contribuicao[filtro.contribuinte];

  for (const { key } of colunasTexto) {
    if (filtro[key]) where[key] = buscarTexto(key, filtro[key]);
  }
  if (filtro.busca) {
    where.OR = colunasTexto.map(({ key }) => ({
      [key]: buscarTexto(key, filtro.busca),
    }));
  }
  return where;
}

export function ordenarEmpresasDaTabela({ ordenarPor, direcao }) {
  return [{ [ordenarPor]: direcao }, { id: "asc" }];
}

export function rotuloContribuinte(contribuinte) {
  if (contribuinte == null) return "Não informado";
  return contribuinte ? "Sim" : "Não";
}
