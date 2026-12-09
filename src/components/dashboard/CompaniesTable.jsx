"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Filter,
  Pencil,
  Plus,
  X,
} from "lucide-react";
import CompanyDetails, { formatarCnpj } from "./CompanyDetails";
import CompanyEditor from "./CompanyEditor";
import MenuExportar from "./MenuExportar";
import {
  BuscaTabela,
  MenuColunasTabela,
  PaginacaoTabela,
} from "./ControlesTabela";
import { apiClient } from "@/lib/api/axiosClient";
import { baixarArquivo } from "@/lib/api/baixarArquivo";
import {
  colunasDaTabelaDeEmpresas as colunas,
  opcoesContribuinte,
  rotuloContribuinte,
  tamanhosPaginaEmpresas,
} from "@/lib/empresas/filtrosTabela";
import { todayInSaoPaulo } from "@/lib/validations/solicitacaoSchema";
import { useAtualizacaoDashboard } from "@/hooks/useAtualizacaoDashboard";
import DashboardCard, {
  DashboardCardHeader,
  DashboardCardFooter,
  dashboardStyles,
} from "./DashboardCard";

const colunasIniciais = Object.fromEntries(
  colunas.map(({ key }) => [key, true]),
);
const opcoesSituacao = [
  { valor: "ativas", rotulo: "Ativas" },
  { valor: "inativas", rotulo: "Inativas" },
];
const opcoesDeFiltro = {
  status: opcoesSituacao,
  contribuinte: opcoesContribuinte,
};
const classeFiltro =
  "siga-controle siga-acao min-h-10 w-full rounded-lg px-3 text-sm text-gray-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100";
const formatos = [
  { formato: "csv", rotulo: "CSV (.csv)" },
  { formato: "xls", rotulo: "Excel (.xls)" },
  { formato: "json", rotulo: "JSON (.json)" },
];

export default function CompaniesTable({ gestao = false }) {
  const idTitulo = useId();
  const idFiltro = useId();
  const tabelaRef = useRef(null);
  const buscaRef = useRef(null);
  const focoEmpresaRef = useRef(null);
  const campoFiltroRef = useRef(null);
  const gatilhoFiltroRef = useRef(null);
  const [busca, setBusca] = useState("");
  const [filtros, setFiltros] = useState({});
  const [colunaFiltro, setColunaFiltro] = useState(null);
  const [visibilidade, setVisibilidade] = useState(colunasIniciais);
  const [ordenacao, setOrdenacao] = useState({
    ordenarPor: "razaoSocial",
    direcao: "asc",
  });
  const [pagina, setPagina] = useState(1);
  const [tamanhoPagina, setTamanhoPagina] = useState(gestao ? 25 : 10);
  const [versao, setVersao] = useState(0);
  const [consulta, setConsulta] = useState(null);
  const [painel, setPainel] = useState(null);
  const [mensagem, setMensagem] = useState("");
  const filtro = useMemo(
    () => ({
      ...filtros,
      busca,
      status: filtros.status || "todos",
      ...(gestao ? {} : ordenacao),
    }),
    [busca, filtros, gestao, ordenacao],
  );
  const chaveConsulta = JSON.stringify([filtro, pagina, tamanhoPagina, versao]);
  const carregando = consulta?.chave !== chaveConsulta;
  const dados = carregando ? null : consulta.dados;
  const erro = carregando ? "" : consulta.erro;
  const total = consulta?.dados?.total ?? 0;
  const paginas = Math.max(1, Math.ceil(total / tamanhoPagina));
  const paginaValida = Math.min(pagina, paginas);
  const colunasVisiveis = colunas.filter(({ key }) => visibilidade[key]);
  const filtrosAplicados = colunas.flatMap((coluna) => {
    const chave = coluna.filtro ?? coluna.key;
    const valor = filtros[chave]?.trim();
    if (!valor) return [];
    const rotuloValor = opcoesDeFiltro[chave]?.find(
      (opcao) => opcao.valor === valor,
    )?.rotulo;
    return [{ chave, rotulo: coluna.label, valor: rotuloValor ?? valor }];
  });

  function fecharPainel() {
    focoEmpresaRef.current = painel?.id;
    setPainel(null);
  }
  useEffect(() => {
    if (painel || carregando || !focoEmpresaRef.current) return;
    const botao = tabelaRef.current?.querySelector(
      `button[data-empresa-id="${focoEmpresaRef.current}"]`,
    );
    (botao || buscaRef.current)?.focus();
    focoEmpresaRef.current = null;
  }, [painel, carregando, dados]);

  useAtualizacaoDashboard(() => setVersao((valor) => valor + 1));
  useEffect(() => {
    const controlador = new AbortController();
    const temporizador = window.setTimeout(async () => {
      try {
        const { data: resposta } = await apiClient.get("/admin/empresas", {
          params: { ...filtro, pagina, tamanhoPagina },
          signal: controlador.signal,
        });
        if (controlador.signal.aborted) return;
        const ultima = Math.max(
          1,
          Math.ceil(resposta.total / resposta.tamanhoPagina),
        );
        if (pagina > ultima) setPagina(ultima);
        else setConsulta({ chave: chaveConsulta, dados: resposta, erro: "" });
      } catch (falha) {
        if (!controlador.signal.aborted) {
          setConsulta({
            chave: chaveConsulta,
            dados: null,
            erro:
              falha.response?.data?.mensagem ||
              "Não foi possível carregar as empresas.",
          });
        }
      }
    }, 250);
    return () => {
      window.clearTimeout(temporizador);
      controlador.abort();
    };
  }, [chaveConsulta, filtro, pagina, tamanhoPagina]);

  useEffect(() => {
    if (colunaFiltro) campoFiltroRef.current?.focus();
  }, [colunaFiltro]);

  function alterarBusca(valor) {
    setBusca(valor);
    setPagina(1);
  }

  function alterarFiltro(chave, valor) {
    setFiltros((atuais) => {
      const novos = { ...atuais };
      if (valor && (valor !== "todos" || !opcoesDeFiltro[chave]))
        novos[chave] = valor;
      else delete novos[chave];
      return novos;
    });
    setPagina(1);
  }

  function fecharFiltro() {
    setColunaFiltro(null);
    gatilhoFiltroRef.current?.focus();
  }

  function limparFiltros() {
    setFiltros({});
    alterarBusca("");
  }

  function ordenarPor(chave) {
    setOrdenacao((atual) => ({
      ordenarPor: chave,
      direcao:
        atual.ordenarPor === chave && atual.direcao === "asc" ? "desc" : "asc",
    }));
    setPagina(1);
  }

  async function exportar(formato) {
    const { data: documento } = await apiClient.get("/admin/empresas", {
      params: { ...filtro, exportar: formato },
      responseType: "blob",
    });
    baixarArquivo(`empresas-siga-${todayInSaoPaulo()}.${formato}`, documento);
  }

  return (
    <DashboardCard aria-labelledby={idTitulo} className="siga-card-fosco">
      <DashboardCardHeader
        headingId={idTitulo}
        eyebrow="Cadastros"
        title="Empresas cadastradas"
        description={
          gestao
            ? "Clique em uma empresa para ver os detalhes, alunos vinculados e solicitações."
            : "Consulte, filtre, organize e exporte os registros de empresas."
        }
      >
        {gestao && (
          <button
            type="button"
            onClick={() => {
              setMensagem("");
              setPainel({ modo: "criar" });
            }}
            className={dashboardStyles.primaryAction}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Criar empresa
          </button>
        )}
      </DashboardCardHeader>
      <div className={dashboardStyles.body}>
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <BuscaTabela
              campoRef={buscaRef}
              rotulo="Buscar empresa"
              valor={busca}
              alterar={alterarBusca}
              maxLength={150}
              placeholder="Buscar por nome, CNPJ, e-mail ou telefone..."
            />
            <div className="relative">
              <Filter
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
              />
              <select
                aria-label="Situação cadastral"
                value={filtro.status}
                onChange={(evento) =>
                  alterarFiltro("status", evento.target.value)
                }
                className="siga-controle siga-acao h-10 rounded-lg pl-9 pr-3 text-sm font-medium text-gray-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              >
                <option value="todos">Todas as situações</option>
                {opcoesSituacao.map(({ valor, rotulo }) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </select>
            </div>
            {!gestao && (
              <MenuColunasTabela
                colunas={colunas}
                visibilidade={visibilidade}
                alternar={(chave) => {
                  setVisibilidade((atual) => ({
                    ...atual,
                    [chave]: !atual[chave],
                  }));
                  if (colunaFiltro?.key === chave) setColunaFiltro(null);
                }}
              />
            )}
          </div>
          <MenuExportar
            visao="empresas"
            filtro={filtro}
            desabilitado={carregando || Boolean(erro)}
            opcoes={
              gestao
                ? []
                : formatos.map(({ formato, rotulo }) => ({
                    rotulo,
                    acao: () => exportar(formato),
                  }))
            }
          />
        </div>
        {!gestao && filtrosAplicados.length > 0 && (
          <div
            className="mt-3 flex flex-wrap items-center gap-2"
            aria-label="Filtros ativos"
          >
            {filtrosAplicados.map(({ chave, rotulo, valor }) => (
              <button
                key={chave}
                type="button"
                aria-label={`Remover filtro de ${rotulo}`}
                title={`${rotulo} · ${valor}`}
                onClick={() => alterarFiltro(chave, "")}
                className="siga-acao inline-flex max-w-full items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-900 hover:bg-blue-100 focus-visible:outline-blue-600"
              >
                <span className="truncate">
                  {rotulo} · {valor}
                </span>
                <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={limparFiltros}
              className="siga-acao rounded px-2 py-1 text-xs font-medium text-blue-800 hover:underline focus-visible:outline-blue-600"
            >
              Limpar filtros
            </button>
          </div>
        )}
        {colunaFiltro && (
          <FiltroColunaEmpresa
            id={idFiltro}
            coluna={colunaFiltro}
            valor={filtros[colunaFiltro.filtro ?? colunaFiltro.key]}
            campoRef={campoFiltroRef}
            alterar={(valor) =>
              alterarFiltro(colunaFiltro.filtro ?? colunaFiltro.key, valor)
            }
            fechar={fecharFiltro}
          />
        )}
        {gestao && mensagem && (
          <p
            role="status"
            className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
          >
            {mensagem}
          </p>
        )}
        {erro && (
          <div role="alert" className={`mt-4 ${dashboardStyles.error}`}>
            {erro}
            <button
              type="button"
              onClick={() => setVersao((valor) => valor + 1)}
              className={`ml-3 ${dashboardStyles.secondaryAction}`}
            >
              Tentar novamente
            </button>
          </div>
        )}
        <div aria-busy={carregando} className="siga-moldura-tabela mt-4">
          <div
            className="siga-rolagem-tabela"
            role="region"
            aria-label="Tabela de empresas"
            tabIndex={0}
          >
            <table ref={tabelaRef} className="siga-tabela min-w-full text-sm">
              <thead>
                <tr>
                  {colunasVisiveis.map((coluna) => {
                    const ordenada =
                      !gestao && ordenacao.ordenarPor === coluna.key;
                    const aberto = colunaFiltro?.key === coluna.key;
                    const ativo = Boolean(filtros[coluna.filtro ?? coluna.key]);
                    const Seta =
                      ordenacao.direcao === "asc" ? ArrowUp : ArrowDown;
                    return (
                      <th
                        key={coluna.key}
                        scope="col"
                        aria-sort={
                          ordenada
                            ? ordenacao.direcao === "asc"
                              ? "ascending"
                              : "descending"
                            : undefined
                        }
                        className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide"
                      >
                        {gestao ? (
                          coluna.label
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => ordenarPor(coluna.key)}
                              className="siga-acao inline-flex items-center gap-1.5 rounded-sm hover:text-[#0a3d7c] focus-visible:outline-blue-600"
                            >
                              {coluna.label}
                              {ordenada && (
                                <Seta
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                            <button
                              type="button"
                              aria-label={`Filtrar por ${coluna.label}`}
                              aria-expanded={aberto}
                              aria-controls={aberto ? idFiltro : undefined}
                              title={
                                ativo
                                  ? `Filtro ativo de ${coluna.label}`
                                  : `Filtrar por ${coluna.label}`
                              }
                              onClick={(evento) => {
                                if (aberto) fecharFiltro();
                                else {
                                  gatilhoFiltroRef.current =
                                    evento.currentTarget;
                                  setColunaFiltro(coluna);
                                }
                              }}
                              className={`siga-acao inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border focus-visible:outline-blue-600 ${ativo || aberto ? "border-blue-200 bg-blue-100 text-blue-800" : "border-transparent text-slate-500 hover:border-blue-200 hover:bg-white hover:text-blue-800"}`}
                            >
                              <Filter
                                className="h-3.5 w-3.5"
                                fill={ativo ? "currentColor" : "none"}
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        )}
                      </th>
                    );
                  })}
                  {gestao && (
                    <th
                      scope="col"
                      className="siga-tabela-acoes px-4 py-3 text-right text-xs font-semibold uppercase"
                    >
                      Ações
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {dados?.itens.length ? (
                  dados.itens.map((empresa) => (
                    <tr
                      key={empresa.id}
                      data-registro=""
                      data-selecionado={gestao && painel?.id === empresa.id}
                      className={gestao ? "cursor-pointer" : undefined}
                      onClick={
                        gestao
                          ? (evento) => {
                              if (
                                evento.target.closest(
                                  "button, a, input, select",
                                )
                              )
                                return;
                              evento.currentTarget
                                .querySelector("button[data-detalhes]")
                                ?.focus();
                              setPainel({ id: empresa.id, modo: "detalhes" });
                            }
                          : undefined
                      }
                    >
                      {colunasVisiveis.map(({ key }) => (
                        <td
                          key={key}
                          className="whitespace-nowrap px-4 py-3 text-gray-600"
                        >
                          {gestao && key === "razaoSocial" ? (
                            <button
                              type="button"
                              data-detalhes
                              data-empresa-id={empresa.id}
                              aria-haspopup="dialog"
                              aria-label={`Ver detalhes de ${empresa.razaoSocial}`}
                              className="rounded text-left font-medium text-gray-900 hover:text-[#0a3d7c] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                              onClick={(evento) => {
                                evento.currentTarget.focus();
                                setPainel({ id: empresa.id, modo: "detalhes" });
                              }}
                            >
                              {empresa.razaoSocial}
                            </button>
                          ) : (
                            <CelulaEmpresa empresa={empresa} coluna={key} />
                          )}
                        </td>
                      ))}
                      {gestao && (
                        <td className="siga-tabela-acoes whitespace-nowrap px-4 py-3 text-right">
                          <button
                            type="button"
                            data-empresa-id={empresa.id}
                            aria-haspopup="dialog"
                            aria-label={`Editar empresa ${empresa.razaoSocial}`}
                            title="Editar empresa"
                            className="siga-acao rounded-lg p-2 text-blue-700 hover:bg-blue-100 focus-visible:outline-blue-600"
                            onClick={(evento) => {
                              evento.currentTarget.focus();
                              setMensagem("");
                              setPainel({ id: empresa.id, modo: "editar" });
                            }}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={colunasVisiveis.length + (gestao ? 1 : 0)}
                      className="px-4 py-10 text-center text-sm text-gray-500"
                    >
                      {carregando ? (
                        <span role="status">Carregando empresas...</span>
                      ) : erro ? (
                        "Listagem indisponível."
                      ) : (
                        "Nenhuma empresa encontrada com os filtros atuais."
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {gestao ? (
        <DashboardCardFooter className="flex-col lg:flex-row lg:justify-between">
          <span className="text-sm text-gray-500">
            {tamanhoPagina} linhas por página
          </span>
          <div className="text-sm text-gray-500" aria-live="polite">
            <span className="font-medium text-gray-800">
              {total ? (paginaValida - 1) * tamanhoPagina + 1 : 0}-
              {Math.min(paginaValida * tamanhoPagina, total)}
            </span>{" "}
            de <span className="font-medium text-gray-800">{total}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Página anterior"
              title="Página anterior"
              disabled={carregando || paginaValida <= 1}
              onClick={() => setPagina(paginaValida - 1)}
              className={dashboardStyles.pageAction}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="px-2 text-xs text-gray-500">
              {paginaValida} de {paginas}
            </span>
            <button
              type="button"
              aria-label="Próxima página"
              title="Próxima página"
              disabled={carregando || paginaValida >= paginas}
              onClick={() => setPagina(paginaValida + 1)}
              className={dashboardStyles.pageAction}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </DashboardCardFooter>
      ) : (
        <PaginacaoTabela
          pagina={pagina}
          tamanho={tamanhoPagina}
          tamanhos={tamanhosPaginaEmpresas}
          total={total}
          carregando={carregando}
          mudarPagina={setPagina}
          mudarTamanho={(valor) => {
            setTamanhoPagina(valor);
            setPagina(1);
          }}
        />
      )}
      {gestao && painel?.modo === "detalhes" && (
        <CompanyDetails
          key={`detalhes-${painel.id}`}
          empresaId={painel.id}
          onClose={fecharPainel}
          onEdit={(focarAcesso = false) => {
            setMensagem("");
            setPainel({ id: painel.id, modo: "editar", focarAcesso });
          }}
        />
      )}
      {gestao && ["editar", "criar"].includes(painel?.modo) && (
        <CompanyEditor
          key={painel.id || "criar"}
          empresaId={painel.id}
          focarAcesso={painel.focarAcesso}
          onClose={fecharPainel}
          onSaved={(texto, criada) => {
            fecharPainel();
            setMensagem(texto);
            if (criada) {
              setFiltros({});
              alterarBusca(criada.cnpj);
            }
          }}
        />
      )}
    </DashboardCard>
  );
}

function FiltroColunaEmpresa({ id, coluna, valor, campoRef, alterar, fechar }) {
  const opcoes = opcoesDeFiltro[coluna.filtro ?? coluna.key];
  return (
    <div
      id={id}
      className="mt-3 flex flex-wrap items-end gap-2 rounded-lg border border-blue-200 bg-blue-50/70 p-3"
      onKeyDown={(evento) => {
        if (evento.key === "Escape") {
          evento.stopPropagation();
          fechar();
        }
      }}
    >
      <label className="flex min-w-0 flex-1 basis-40 flex-col gap-1.5 text-xs font-semibold text-blue-900 sm:max-w-xs">
        {`Filtro de ${coluna.label}`}
        {opcoes ? (
          <select
            ref={campoRef}
            value={valor ?? "todos"}
            onChange={(evento) => alterar(evento.target.value)}
            className={classeFiltro}
          >
            <option value="todos">Todos</option>
            {opcoes.map((opcao) => (
              <option key={opcao.valor} value={opcao.valor}>
                {opcao.rotulo}
              </option>
            ))}
          </select>
        ) : (
          <input
            ref={campoRef}
            value={valor ?? ""}
            onChange={(evento) => alterar(evento.target.value)}
            maxLength={150}
            placeholder={`Buscar em ${coluna.label.toLowerCase()}`}
            className={classeFiltro}
          />
        )}
      </label>
      <button
        type="button"
        disabled={!valor}
        onClick={() => {
          alterar("");
          campoRef.current?.focus();
        }}
        className={dashboardStyles.secondaryAction}
      >
        Limpar
      </button>
      <button
        type="button"
        onClick={fechar}
        className={dashboardStyles.secondaryAction}
      >
        Fechar filtro
      </button>
    </div>
  );
}

function CelulaEmpresa({ empresa, coluna }) {
  if (coluna === "razaoSocial")
    return (
      <span className="font-medium text-gray-900">{empresa.razaoSocial}</span>
    );
  if (coluna === "cnpj") return formatarCnpj(empresa.cnpj);
  if (coluna === "contribuinte")
    return rotuloContribuinte(empresa.contribuinte);
  if (coluna === "ativa") {
    return (
      <span
        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${empresa.ativa ? "bg-green-50 text-green-700 ring-green-600/20" : "bg-gray-100 text-gray-600 ring-gray-500/20"}`}
      >
        {empresa.ativa ? "Ativa" : "Inativa"}
      </span>
    );
  }
  return empresa[coluna] || "—";
}
