"use client";

import { useState, useEffect, useCallback } from "react";
import { Mail, RefreshCw } from "lucide-react";
import DashboardCard, {
  DashboardCardHeader,
  DashboardCardFooter,
  dashboardStyles,
} from "@/components/dashboard/DashboardCard";
import { SolicitacaoCard } from "@/components/dashboard/SolicitacaoCard";
import { SolicitacaoDetalhes } from "@/components/dashboard/SolicitacaoDetalhes";
import { SolicitacoesAnalytics } from "@/components/dashboard/SolicitacoesAnalytics";
import { apiClient } from "@/lib/api/axiosClient";
import { contarPorSituacao } from "@/lib/dashboard/solicitacoesResumo";
import AtualizacoesEmpresas from "@/components/dashboard/AtualizacoesEmpresas";
import { useAtualizacaoDashboard } from "@/hooks/useAtualizacaoDashboard";
import { useVisualizacoesSolicitacoes } from "@/context/VisualizacoesSolicitacoes";

export default function AdminSolicitacoesPage() {
  const { idsAtivas, registrarVisualizacao } = useVisualizacoesSolicitacoes();
  const [novasNestaVisita, setNovasNestaVisita] = useState(() => new Set());
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [versao, setVersao] = useState(0);
  const [selecionadaId, setSelecionadaId] = useState(null);
  const [busca, setBusca] = useState("");
  const [historico, setHistorico] = useState(false);
  const primeiraCarga = carregando && !dados;
  useAtualizacaoDashboard(() => setVersao((valor) => valor + 1));

  useEffect(() => {
    const controlador = new AbortController();
    async function carregarDados() {
      setCarregando(true);
      setErro(null);
      try {
        const response = await apiClient.get("/admin/solicitacoes", {
          signal: controlador.signal,
        });
        if (controlador.signal.aborted) return;
        const novas = registrarVisualizacao(
          response.data.solicitacoes
            .filter(({ ativa }) => ativa)
            .map(({ id }) => id),
        );
        if (novas.length) {
          setNovasNestaVisita(
            (anteriores) => new Set([...anteriores, ...novas]),
          );
        }
        setDados(response.data);
      } catch (err) {
        if (!controlador.signal.aborted)
          setErro(
            err.response?.data?.error ||
              err.response?.data?.mensagem ||
              err.response?.data?.message ||
              "Falha ao carregar as solicitações. Tente novamente.",
          );
      } finally {
        if (!controlador.signal.aborted) setCarregando(false);
      }
    }
    carregarDados();
    return () => controlador.abort();
  }, [versao, idsAtivas, registrarVisualizacao]);

  const solicitacoes = dados?.solicitacoes || [];
  const naSecao = solicitacoes.filter((item) => item.ativa !== historico);
  const selecionada = solicitacoes.find((item) => item.id === selecionadaId);
  const normalizar = (valor) =>
    String(valor || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const visiveis = naSecao.filter((item) =>
    normalizar(
      [
        item.empresa?.razaoSocial,
        item.empresa?.nomeFantasia,
        item.cursos,
        item.id,
      ].join(" "),
    ).includes(normalizar(busca.trim())),
  );
  if (historico)
    visiveis.sort(
      (a, b) =>
        Date.parse(b.encerradaEm || b.criadoEm) -
        Date.parse(a.encerradaEm || a.criadoEm),
    );

  const atualizarSolicitacao = useCallback((alteracao) => {
    if (!alteracao) {
      setVersao((valor) => valor + 1);
      return;
    }
    setDados((anterior) => {
      const novas = anterior.solicitacoes.map((item) =>
        item.id === alteracao.id ? { ...item, ...alteracao } : item,
      );
      return {
        ...anterior,
        solicitacoes: novas,
        analytics: {
          ...anterior.analytics,
          statusData: contarPorSituacao(novas).categorias,
        },
      };
    });
  }, []);

  return (
    <div className="siga-pagina siga-entrada space-y-6" aria-busy={carregando}>
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Solicitações</h1>
        <p className="mt-1 text-sm text-gray-500">
          Acompanhe os pedidos de aprendizes enviados pelas empresas parceiras.
        </p>
      </header>
      {dados && !erro && (
        <SolicitacoesAnalytics
          dadosStatus={dados.analytics?.statusData}
          dadosMensais={dados.analytics?.monthlyData}
        />
      )}
      <AtualizacoesEmpresas
        abrirSolicitacao={setSelecionadaId}
        atualizar={() => setVersao((v) => v + 1)}
      />
      <DashboardCard aria-labelledby="solicitacoes-titulo">
        <DashboardCardHeader
          headingId="solicitacoes-titulo"
          eyebrow="Empresas parceiras"
          title={
            historico ? "Histórico de solicitações" : "Solicitações ativas"
          }
          description="Consulte os pedidos, indique alunos e acompanhe a situação de cada solicitação."
          icon={Mail}
        />
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-gray-100 px-4 py-4 sm:px-5">
          <div
            role="group"
            aria-label="Situação das solicitações"
            className="flex min-w-0 flex-wrap gap-2"
          >
            <button
              type="button"
              aria-pressed={!historico}
              onClick={() => setHistorico(false)}
              className={
                historico
                  ? dashboardStyles.secondaryAction
                  : dashboardStyles.primaryAction
              }
            >
              Ativas
            </button>
            <button
              type="button"
              aria-pressed={historico}
              onClick={() => setHistorico(true)}
              className={
                historico
                  ? dashboardStyles.primaryAction
                  : dashboardStyles.secondaryAction
              }
            >
              Histórico de solicitações
            </button>
          </div>
          <label className="flex w-full min-w-0 max-w-md flex-col gap-1 text-xs text-gray-600 sm:flex-[1_1_16rem]">
            Buscar solicitação
            <input
              value={busca}
              disabled={primeiraCarga}
              maxLength={150}
              onChange={(evento) => setBusca(evento.target.value)}
              placeholder="Empresa, curso ou número da solicitação"
              className="min-h-10 rounded-lg border border-gray-200 px-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>
        </div>
        <div className={dashboardStyles.body}>
          {primeiraCarga ? (
            <p
              role="status"
              className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500"
            >
              <RefreshCw
                className="h-4 w-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              Carregando solicitações…
            </p>
          ) : erro ? (
            <div role="alert" className={dashboardStyles.error}>
              <p>{erro}</p>
              <button
                type="button"
                onClick={() => setVersao((valor) => valor + 1)}
                className={`mt-3 ${dashboardStyles.secondaryAction}`}
              >
                Tentar novamente
              </button>
            </div>
          ) : visiveis.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-200 bg-gray-50/50 px-6 py-12 text-center text-sm text-gray-500">
              {naSecao.length
                ? "Nenhuma solicitação encontrada para os filtros selecionados."
                : historico
                  ? "Nenhuma solicitação no histórico."
                  : "Nenhuma solicitação ativa."}
            </p>
          ) : (
            <div className="siga-grade-cards">
              {visiveis.map((item) => (
                <SolicitacaoCard
                  key={item.id}
                  solicitacao={item}
                  nova={novasNestaVisita.has(item.id)}
                  onSelect={setSelecionadaId}
                />
              ))}
            </div>
          )}
        </div>
        <DashboardCardFooter className="justify-between">
          <span>
            {dados && !erro
              ? `${visiveis.length} de ${naSecao.length} solicitações`
              : "Pedidos das empresas parceiras"}
          </span>
          <span>Mais recentes primeiro</span>
        </DashboardCardFooter>
      </DashboardCard>
      {selecionada && (
        <SolicitacaoDetalhes
          key={selecionada.id}
          solicitacao={selecionada}
          onClose={() => setSelecionadaId(null)}
          onUpdated={atualizarSolicitacao}
        />
      )}
    </div>
  );
}
