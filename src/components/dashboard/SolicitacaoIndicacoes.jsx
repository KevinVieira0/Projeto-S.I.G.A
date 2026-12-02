"use client";

import React, { useEffect, useId, useState } from "react";
import {
  Check,
  ChevronDown,
  CircleAlert,
  CircleHelp,
  ListChecks,
} from "lucide-react";
import { apiClient } from "@/lib/api/axiosClient";
import { formatarDataCriacao } from "@/lib/dashboard/solicitacoesResumo";
import { dashboardStyles } from "./DashboardCard";

const botao = dashboardStyles.secondaryAction;

const estilosCriterio = {
  ATENDIDO: {
    rotulo: "Atendido",
    Icone: Check,
    segmento: "bg-emerald-500",
    card: "border-emerald-100 bg-emerald-50/75",
    texto: "text-emerald-800",
  },
  INCOMPATIVEL: {
    rotulo: "Fora do perfil",
    Icone: CircleAlert,
    segmento: "bg-amber-500",
    card: "border-amber-100 bg-amber-50/75",
    texto: "text-amber-900",
  },
  NAO_INFORMADO: {
    rotulo: "Não informado",
    Icone: CircleHelp,
    segmento: "bg-slate-300",
    card: "border-slate-200 bg-slate-50",
    texto: "text-slate-700",
  },
};

function ListaCandidatos({
  alunos,
  total,
  pagina,
  tamanhoPagina,
  mudarPagina,
  selecionados,
  alternar,
  ocupado,
  mensagemVazia,
  mostrarCompatibilidade = false,
}) {
  const listaId = useId();
  const paginas = Math.ceil(total / tamanhoPagina);
  const limiteAtingido = Object.keys(selecionados).length >= 50;
  return (
    <div className="space-y-2">
      {alunos.length ? (
        <div
          className={`${mostrarCompatibilidade ? "max-h-[30rem]" : "max-h-56"} space-y-2 overflow-y-auto overscroll-contain p-0.5`}
        >
          {alunos.map((aluno) => {
            const selecionado = selecionados[aluno.alunoId];
            const marcado = selecionado?.matriculaId === aluno.matriculaId;
            const bloqueado =
              ocupado || (!marcado && (limiteAtingido || Boolean(selecionado)));
            const compatibilidade =
              mostrarCompatibilidade && aluno.compatibilidade;
            const itemId = `${listaId}-${aluno.matriculaId}`;
            return (
              <label
                key={aluno.matriculaId}
                className={`flex min-w-0 items-start gap-3 rounded-xl border px-3 py-3 shadow-sm outline-none focus-within:ring-2 focus-within:ring-inset focus-within:ring-blue-500 motion-safe:transition-colors ${marcado ? "border-blue-500 bg-blue-50/70" : "border-slate-200 bg-white"} ${bloqueado ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:border-blue-300 hover:bg-blue-50/40"}`}
              >
                <input
                  type="checkbox"
                  checked={marcado}
                  disabled={bloqueado}
                  onChange={() => alternar(aluno)}
                  aria-labelledby={`${itemId}-nome`}
                  aria-describedby={
                    compatibilidade
                      ? `${itemId}-dados ${itemId}-resumo`
                      : `${itemId}-dados`
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-blue-700"
                />
                <span className="min-w-0 flex-1 break-words">
                  <span className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <span className="min-w-0">
                      <span
                        id={`${itemId}-nome`}
                        className="block text-sm font-semibold text-slate-900"
                      >
                        {aluno.nome}
                      </span>
                      <span
                        id={`${itemId}-dados`}
                        className="mt-1 block text-xs leading-relaxed text-slate-600"
                      >
                        {[
                          aluno.idade == null ? null : `${aluno.idade} anos`,
                          aluno.curso || "Curso não informado",
                          aluno.turma,
                          aluno.periodo,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    {compatibilidade && (
                      <ResumoCompatibilidade
                        dados={compatibilidade}
                        id={`${itemId}-resumo`}
                      />
                    )}
                  </span>
                  {compatibilidade && (
                    <CriteriosCompatibilidade dados={compatibilidade} />
                  )}
                </span>
              </label>
            );
          })}
        </div>
      ) : (
        <p className="py-2 text-xs text-gray-600">{mensagemVazia}</p>
      )}
      {paginas > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
          <button
            type="button"
            className={botao}
            disabled={ocupado || pagina <= 1}
            onClick={() => mudarPagina(pagina - 1)}
          >
            Anterior
          </button>
          <span>
            Página {pagina} de {paginas}
          </span>
          <button
            type="button"
            className={botao}
            disabled={ocupado || pagina >= paginas}
            onClick={() => mudarPagina(pagina + 1)}
          >
            Próxima
          </button>
        </div>
      )}
    </div>
  );
}

function ResumoCompatibilidade({ dados, id }) {
  return (
    <span
      id={id}
      className="block rounded-lg border border-blue-100 bg-blue-50/75 px-3 py-2 sm:w-52 sm:shrink-0"
    >
      <span className="flex items-baseline gap-2 text-[#0a3d7c]">
        <strong className="text-lg leading-none tabular-nums">
          {dados.percentual}%
        </strong>
        <span className="text-xs font-medium">de compatibilidade</span>
      </span>
      <span className="mt-1 block text-xs text-slate-700">
        {dados.atendidas} de {dados.total}{" "}
        {dados.total === 1 ? "preferência atendida" : "preferências atendidas"}
      </span>
      <span aria-hidden="true" className="mt-2 flex gap-1">
        {dados.criterios.map(({ chave, estado }) => (
          <span
            key={chave}
            className={`h-1.5 flex-1 rounded-full ${estilosCriterio[estado].segmento}`}
          />
        ))}
      </span>
    </span>
  );
}

function CriteriosCompatibilidade({ dados }) {
  return (
    <span className="mt-3 grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]">
      {dados.criterios.map(({ chave, rotulo, estado, esperado, informado }) => {
        const estilo = estilosCriterio[estado];
        const { Icone } = estilo;
        const distancia = chave === "idade" ? dados.distanciaFaixaEtaria : null;
        let resultado = estilo.rotulo;
        if (estado === "INCOMPATIVEL" && distancia) {
          const anos = Math.abs(distancia);
          resultado = `${anos} ${anos === 1 ? "ano" : "anos"} ${distancia > 0 ? "acima" : "abaixo"} da faixa`;
        }

        return (
          <span
            key={chave}
            className={`flex min-w-0 items-start gap-2 rounded-lg border px-2.5 py-2 text-xs ${estilo.card}`}
          >
            <Icone
              aria-hidden="true"
              className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${estilo.texto}`}
            />
            <span className="min-w-0">
              <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 leading-snug">
                <span className="font-medium text-slate-900">{rotulo}</span>
                <span className={`font-semibold ${estilo.texto}`}>
                  {resultado}
                </span>
              </span>
              <span className="mt-1 block leading-snug text-slate-600">
                {informado}
                {estado !== "ATENDIDO" && (
                  <>
                    {informado && " · "}Pedido: {esperado}
                  </>
                )}
              </span>
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function SolicitacaoIndicacoes({
  solicitacao,
  disabled,
  onBusyChange,
  onUpdated,
}) {
  const tituloId = useId();
  const [consulta, setConsulta] = useState(null);
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const [paginaDisponiveis, setPaginaDisponiveis] = useState(1);
  const [versao, setVersao] = useState(0);
  const [selecionados, setSelecionados] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState("");
  const [sucesso, setSucesso] = useState("");
  const chaveConsulta = JSON.stringify([
    solicitacao.id,
    solicitacao.ativa,
    busca,
    pagina,
    paginaDisponiveis,
    versao,
  ]);
  const carregando = consulta?.chave !== chaveConsulta;
  const erroLeitura = carregando ? "" : consulta.erro;
  const dados = consulta?.dados;
  const ativa = solicitacao.ativa !== false && dados?.ativa !== false;
  const bloqueio = dados?.bloqueio;
  const parcial = dados?.recomendacao === "parcial";
  const selecionadosLista = Object.values(selecionados);
  const ocupado = disabled || salvando;

  useEffect(() => {
    const controlador = new AbortController();
    const temporizador = window.setTimeout(async () => {
      try {
        const { data } = await apiClient.get(
          `/admin/solicitacoes/${solicitacao.id}/indicacoes`,
          {
            params: { busca, pagina, paginaDisponiveis },
            signal: controlador.signal,
          },
        );
        if (!controlador.signal.aborted) {
          const ultima = Math.max(
            1,
            Math.ceil(data.total / data.tamanhoPagina),
          );
          const ultimaDisponiveis = Math.max(
            1,
            Math.ceil(data.totalDisponiveis / data.tamanhoPagina),
          );
          if (pagina > ultima) setPagina(ultima);
          if (paginaDisponiveis > ultimaDisponiveis)
            setPaginaDisponiveis(ultimaDisponiveis);
          setConsulta({ chave: chaveConsulta, dados: data, erro: "" });
          if (!data.ativa || data.bloqueio) setSelecionados({});
          if (!data.ativa && solicitacao.ativa)
            onUpdated({
              id: solicitacao.id,
              ativa: false,
              encerradaEm: data.encerradaEm,
              motivoEncerramento: data.motivoEncerramento,
            });
        }
      } catch (e) {
        if (!controlador.signal.aborted)
          setConsulta((anterior) => ({
            chave: chaveConsulta,
            dados: anterior?.dados,
            erro:
              e.response?.data?.mensagem ||
              e.response?.data?.message ||
              "Não foi possível carregar os alunos.",
          }));
      }
    }, 250);
    return () => {
      controlador.abort();
      window.clearTimeout(temporizador);
    };
  }, [
    solicitacao.id,
    solicitacao.ativa,
    busca,
    pagina,
    paginaDisponiveis,
    chaveConsulta,
    onUpdated,
  ]);

  function alternar(aluno) {
    setSelecionados((anterior) => {
      const novos = { ...anterior };
      const selecionado = novos[aluno.alunoId];
      if (selecionado?.matriculaId === aluno.matriculaId)
        delete novos[aluno.alunoId];
      else if (!selecionado && Object.keys(novos).length < 50)
        novos[aluno.alunoId] = aluno;
      return novos;
    });
    setErroEnvio("");
    setSucesso("");
  }

  async function indicar(evento) {
    evento.preventDefault();
    if (
      ocupado ||
      carregando ||
      erroLeitura ||
      !ativa ||
      bloqueio ||
      !selecionadosLista.length
    )
      return;
    setSalvando(true);
    onBusyChange(true);
    setErroEnvio("");
    setSucesso("");
    try {
      const { data } = await apiClient.post(
        `/admin/solicitacoes/${solicitacao.id}/indicacoes`,
        {
          matriculaIds: selecionadosLista.map(({ matriculaId }) => matriculaId),
        },
      );
      setSucesso(
        `${data.quantidade} ${data.quantidade === 1 ? "aluno indicado" : "alunos indicados"} com sucesso.`,
      );
      setSelecionados({});
      setVersao((valor) => valor + 1);
      onUpdated();
      window.dispatchEvent(new Event("alunos:sincronizados"));
    } catch (e) {
      setErroEnvio(
        e.response?.data?.mensagem ||
          e.response?.data?.message ||
          "Não foi possível indicar os alunos. Tente novamente.",
      );
      if (e.response?.status === 409) {
        setSelecionados({});
        setVersao((valor) => valor + 1);
        onUpdated();
      }
    } finally {
      setSalvando(false);
      onBusyChange(false);
    }
  }

  return (
    <section
      aria-labelledby={tituloId}
      className="space-y-4 border-t border-gray-100 px-6 py-5"
    >
      <h3 id={tituloId} className="text-base font-semibold text-gray-900">
        Indicação de alunos
      </h3>
      {!ativa && carregando && (
        <p role="status" className="text-sm text-gray-500">
          Carregando indicações…
        </p>
      )}
      {dados && (
        <div className="siga-card p-3">
          <h4 className="text-sm font-semibold text-gray-800">
            Alunos indicados ({dados.indicacoes.length})
          </h4>
          {dados.indicacoes.length ? (
            <ul className="mt-2 max-h-56 space-y-3 overflow-y-auto">
              {dados.indicacoes.map((aluno) => (
                <li key={aluno.id} className="text-xs text-gray-500">
                  <p className="break-words font-semibold text-gray-900">
                    {aluno.nome}
                  </p>
                  <p className="break-words">
                    {aluno.curso} · {aluno.turma}
                  </p>
                  <p>
                    Indicado em {formatarDataCriacao(aluno.indicadoEm)} ·
                    Situação na solicitação: {aluno.status}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-gray-500">
              Nenhum aluno indicado para esta solicitação.
            </p>
          )}
        </div>
      )}
      {!ativa && (
        <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
          Solicitação finalizada. Novas indicações estão encerradas. As
          indicações anteriores permanecem no histórico.
        </p>
      )}
      {erroLeitura && (
        <div
          role="alert"
          className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700"
        >
          <p>{erroLeitura}</p>
          <button
            type="button"
            className={`${botao} mt-2`}
            disabled={ocupado}
            onClick={() => setVersao((valor) => valor + 1)}
          >
            Tentar novamente
          </button>
        </div>
      )}
      {erroEnvio && (
        <p
          role="alert"
          className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700"
        >
          {erroEnvio}
        </p>
      )}
      {sucesso && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700"
        >
          {sucesso}
        </p>
      )}
      {ativa && bloqueio && (
        <p
          role="status"
          className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800"
        >
          {bloqueio}
        </p>
      )}
      {ativa && !bloqueio && (
        <form onSubmit={indicar} className="space-y-3">
          <label className="block text-xs font-medium text-gray-600">
            Buscar aluno, curso ou turma
            <input
              value={busca}
              maxLength={150}
              disabled={ocupado}
              onChange={(evento) => {
                setBusca(evento.target.value);
                setPagina(1);
                setPaginaDisponiveis(1);
              }}
              className="mt-1 min-h-10 w-full rounded-lg border border-gray-200 px-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            />
          </label>
          {carregando ? (
            <p role="status" className="py-4 text-sm text-gray-500">
              Carregando alunos…
            </p>
          ) : (
            !erroLeitura &&
            dados && (
              <>
                <section
                  aria-label="Alunos recomendados"
                  className="siga-card siga-card-admin space-y-3 border-blue-200 bg-blue-50/70 p-3 sm:p-4"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="shrink-0 rounded-lg bg-blue-100 p-2 text-[#0a3d7c]">
                      <ListChecks aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <h4 className="text-sm font-semibold text-[#0a3d7c]">
                      {parcial ? "Perfis mais próximos" : "Alunos recomendados"}{" "}
                      ({dados.total})
                    </h4>
                  </div>
                  {dados.recomendacao === "sem-elegiveis" ? (
                    <p className="text-xs leading-relaxed text-slate-600">
                      Nenhum aluno elegível. A indicação exige cadastro e
                      matrícula disponíveis, sem vínculo ativo ou indicação
                      anterior nesta solicitação.
                    </p>
                  ) : dados.recomendacao === "sem-preferencias" ? (
                    <p className="text-xs leading-relaxed text-slate-600">
                      A solicitação está sem preferências de perfil. Use a lista
                      de alunos disponíveis para selecionar.
                    </p>
                  ) : (
                    <>
                      <p className="text-xs text-slate-600">
                        {parcial
                          ? "Mais preferências atendidas primeiro. A proximidade da faixa etária desempata quando aplicável."
                          : "Alunos disponíveis que atendem a todas as preferências do pedido."}
                      </p>
                      <ListaCandidatos
                        alunos={dados.alunos}
                        total={dados.total}
                        pagina={pagina}
                        tamanhoPagina={dados.tamanhoPagina}
                        mudarPagina={setPagina}
                        selecionados={selecionados}
                        alternar={alternar}
                        ocupado={ocupado}
                        mostrarCompatibilidade={parcial}
                        mensagemVazia="Nenhum aluno recomendado para esta busca."
                      />
                    </>
                  )}
                </section>
                <details className="siga-card siga-card-interativo siga-expansivel">
                  <summary className="siga-cabecalho-expansivel flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-gray-900 hover:bg-gray-50 focus-visible:outline-blue-600">
                    Todos os alunos disponíveis ({dados.totalDisponiveis})
                    <ChevronDown
                      className="siga-seta-expansao text-gray-500"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="px-3 pb-3">
                    <ListaCandidatos
                      alunos={dados.disponiveis}
                      total={dados.totalDisponiveis}
                      pagina={paginaDisponiveis}
                      tamanhoPagina={dados.tamanhoPagina}
                      mudarPagina={setPaginaDisponiveis}
                      selecionados={selecionados}
                      alternar={alternar}
                      ocupado={ocupado}
                      mensagemVazia="Nenhum aluno disponível para esta busca."
                    />
                  </div>
                </details>
              </>
            )
          )}
          {selecionadosLista.length > 0 && (
            <div className="siga-card bg-gray-50 p-3">
              <h4 className="text-sm font-semibold text-gray-900">
                Revisar selecionados ({selecionadosLista.length})
              </h4>
              <ul className="mt-2 max-h-36 space-y-2 overflow-y-auto">
                {selecionadosLista.map((aluno) => (
                  <li
                    key={aluno.alunoId}
                    className="flex items-start justify-between gap-2 text-xs"
                  >
                    <p className="min-w-0 break-words text-gray-600">
                      <strong className="block font-semibold text-gray-900">
                        {aluno.nome}
                      </strong>
                      {aluno.curso} · {aluno.turma}
                    </p>
                    <button
                      type="button"
                      disabled={ocupado}
                      aria-label={`Remover ${aluno.nome} da seleção`}
                      className="shrink-0 rounded px-2 py-1 font-medium text-blue-800 hover:bg-blue-100"
                      onClick={() => alternar(aluno)}
                    >
                      Remover
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={
                ocupado ||
                carregando ||
                Boolean(erroLeitura) ||
                !selecionadosLista.length
              }
              className={dashboardStyles.primaryAction}
            >
              {salvando
                ? "Indicando…"
                : `Indicar selecionados (${selecionadosLista.length})`}
            </button>
            {selecionadosLista.length > 0 && (
              <button
                type="button"
                className={botao}
                disabled={ocupado}
                onClick={() => setSelecionados({})}
              >
                Limpar seleção
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
