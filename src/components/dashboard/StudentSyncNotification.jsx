"use client";

import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Clock3,
  RefreshCw,
} from "lucide-react";
import {
  INTERVALO_SINCRONIZACAO_MS,
  useSincronizacaoAlunos,
} from "@/hooks/useSincronizacaoAlunos";
import { dashboardStyles } from "./DashboardCard";

export default function StudentSyncNotification() {
  const {
    isLoading: carregando,
    resposta,
    erro,
    ultimaSincronizacao,
    sincronizar,
  } = useSincronizacaoAlunos({
    automatico: true,
    intervaloMs: INTERVALO_SINCRONIZACAO_MS,
  });
  const recebimentos = resposta?.recebimentos;
  const pendencias = recebimentos?.pendencias || [];
  const recusados =
    (recebimentos?.alunos.invalidos || 0) +
    (recebimentos?.empresas.invalidos || 0);
  const minutos = Math.round(INTERVALO_SINCRONIZACAO_MS / 60_000);
  let titulo = "Sincronização automática ativa";
  let descricao = `Atualização a cada ${minutos} minutos`;
  let corBolinha = "bg-blue-500";
  let Icone = Clock3;
  if (carregando) {
    titulo = "Sincronizando cadastros";
    descricao = "Buscando dados do Google Sheets";
    corBolinha = "bg-blue-500";
    Icone = RefreshCw;
  } else if (erro) {
    titulo = "Falha na sincronização";
    descricao = "Clique para visualizar o erro";
    corBolinha = "bg-red-500";
    Icone = AlertCircle;
  } else if (resposta?.desativada) {
    titulo = "Integração desativada";
    descricao = resposta.mensagem;
  } else if (pendencias.length) {
    titulo = "Sincronização com pendências";
    descricao = pendencias[0];
    corBolinha = "bg-amber-500";
    Icone = AlertCircle;
  } else if (recebimentos?.espelho.desativado) {
    titulo = "Cadastros processados";
    descricao = "Espelhamento desativado";
  } else if (recebimentos) {
    titulo = "Cadastros atualizados";
    descricao = recusados
      ? `${recusados} ${recusados === 1 ? "envio recusado" : "envios recusados"} · veja os detalhes`
      : ultimaSincronizacao
        ? `Atualizado às ${formatarHorario(ultimaSincronizacao)}`
        : "Sincronização concluída";
    corBolinha = "bg-emerald-500";
    Icone = CheckCircle2;
  }
  return (
    <div className="w-full" aria-live="polite">
      <details className="siga-card siga-card-interativo siga-expansivel siga-aviso-sync ml-auto overflow-hidden">
        <summary
          className="
            siga-cabecalho-expansivel flex w-full cursor-pointer items-center gap-3 px-4 py-3
            text-left hover:bg-gray-50
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-inset
            focus-visible:ring-blue-600
          "
        >
          <span className="relative flex h-3 w-3 shrink-0">
            {carregando && (
              <span
                className="
                  absolute inline-flex h-full w-full
                  rounded-full motion-safe:animate-ping
                  bg-blue-400 opacity-75
                "
              />
            )}

            <span
              className={`relative inline-flex h-3 w-3 rounded-full ${corBolinha}`}
            />
          </span>

          <Icone
            className={`h-5 w-5 shrink-0 text-gray-500 ${carregando ? "animate-spin motion-reduce:animate-none" : ""}`}
            aria-hidden="true"
          />

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-gray-900">
              {titulo}
            </p>

            <p className="truncate text-xs text-gray-500">{descricao}</p>
          </div>

          <ChevronDown
            className="siga-seta-expansao text-gray-500"
            aria-hidden="true"
          />
        </summary>

        <div className="border-t border-gray-100 px-4 py-4">
          <dl className="flex flex-wrap gap-3">
            <div className="min-w-0 grow basis-44 rounded-lg bg-slate-50 px-3 py-2.5">
              <dt className="text-xs text-gray-600">Intervalo automático</dt>

              <dd className="mt-1 text-sm font-semibold text-blue-900">
                {minutos} minutos
              </dd>
            </div>

            {ultimaSincronizacao && (
              <div className="min-w-0 grow basis-44 rounded-lg bg-slate-50 px-3 py-2.5">
                <dt className="text-xs text-gray-600">Última verificação</dt>

                <dd className="mt-1 text-sm font-medium text-gray-700">
                  {formatarDataHora(ultimaSincronizacao)}
                </dd>
              </div>
            )}
          </dl>

          {erro && (
            <div className="mt-3 rounded-lg bg-red-50 p-3 text-xs leading-relaxed text-red-700">
              {erro}
            </div>
          )}

          {recebimentos && (
            <p className="mt-3 rounded-lg bg-blue-50 p-3 text-xs leading-relaxed text-blue-900">
              {recebimentos.alunos.criados} alunos criados e{" "}
              {recebimentos.alunos.atualizados} atualizados.{" "}
              {recebimentos.empresas.criados} empresas criadas e{" "}
              {recebimentos.empresas.atualizados} atualizadas.
            </p>
          )}
          {recusados > 0 && (
            <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
              {recusados}{" "}
              {recusados === 1
                ? "envio recusado por dados inválidos."
                : "envios recusados por dados inválidos."}{" "}
              Confira a coluna Erros nas abas de recebimentos e envie uma nova
              resposta para corrigir os dados.
            </p>
          )}
          {pendencias.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 rounded-lg bg-amber-50 px-7 py-3 text-xs text-amber-800">
              {pendencias.map((pendencia) => (
                <li key={pendencia}>{pendencia}</li>
              ))}
            </ul>
          )}
          {(erro || pendencias.length > 0) && (
            <button
              type="button"
              className={`${dashboardStyles.secondaryAction} mt-3`}
              disabled={carregando}
              onClick={sincronizar}
            >
              Tentar sincronizar novamente
            </button>
          )}
          {!resposta && !erro && (
            <p className="mt-3 text-xs leading-relaxed text-gray-500">
              A primeira sincronização será executada automaticamente.
            </p>
          )}
        </div>
      </details>
    </div>
  );
}

function formatarHorario(dados) {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(dados);
}

function formatarDataHora(dados) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(dados);
}
