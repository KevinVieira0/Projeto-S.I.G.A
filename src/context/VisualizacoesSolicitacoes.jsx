"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { apiClient } from "@/lib/api/axiosClient";

const Contexto = createContext(null);
const eventoLeitura = "siga:solicitacoes:leitura";
const vazio = "[]";
const visualizacoesEmMemoria = new Map();

function lerVisualizacoes(chave) {
  try {
    return (
      visualizacoesEmMemoria.get(chave) ?? localStorage.getItem(chave) ?? vazio
    );
  } catch {
    return visualizacoesEmMemoria.get(chave) ?? vazio;
  }
}

function interpretarVisualizacoes(valor) {
  try {
    const ids = JSON.parse(valor);
    return new Set(Array.isArray(ids) ? ids : []);
  } catch {
    return new Set();
  }
}

export function VisualizacoesSolicitacoesProvider({
  administradorId,
  children,
}) {
  const chave = `siga:solicitacoes:lidas:${administradorId}`;
  const [idsAtivas, setIdsAtivas] = useState([]);
  const assinar = useCallback(
    (notificar) => {
      function aoAlterarArmazenamento(evento) {
        if (evento.key === chave || evento.key === null) notificar();
      }
      window.addEventListener("storage", aoAlterarArmazenamento);
      window.addEventListener(eventoLeitura, notificar);
      return () => {
        window.removeEventListener("storage", aoAlterarArmazenamento);
        window.removeEventListener(eventoLeitura, notificar);
      };
    },
    [chave],
  );
  const snapshot = useSyncExternalStore(
    assinar,
    () => lerVisualizacoes(chave),
    () => vazio,
  );
  const visualizadas = useMemo(
    () => interpretarVisualizacoes(snapshot),
    [snapshot],
  );
  const registrarVisualizacao = useCallback(
    (ids) => {
      const lidas = interpretarVisualizacoes(lerVisualizacoes(chave));
      const novas = ids.filter((id) => !lidas.has(id));
      if (!novas.length) return novas;
      const valor = JSON.stringify([...lidas, ...novas]);
      try {
        localStorage.setItem(chave, valor);
        visualizacoesEmMemoria.delete(chave);
      } catch {
        visualizacoesEmMemoria.set(chave, valor);
      }
      window.dispatchEvent(new Event(eventoLeitura));
      return novas;
    },
    [chave],
  );

  useEffect(() => {
    let emAndamento;
    async function atualizar() {
      if (document.visibilityState !== "visible" || emAndamento) return;
      const controlador = new AbortController();
      emAndamento = controlador;
      try {
        const { data } = await apiClient.get(
          "/admin/solicitacoes/notificacoes",
          {
            signal: controlador.signal,
          },
        );
        if (!controlador.signal.aborted && Array.isArray(data.ids)) {
          setIdsAtivas((anteriores) =>
            anteriores.length === data.ids.length &&
            anteriores.every((id, indice) => id === data.ids[indice])
              ? anteriores
              : data.ids,
          );
        }
      } catch (erro) {
        if (
          !controlador.signal.aborted &&
          [401, 403].includes(erro.response?.status)
        ) {
          setIdsAtivas((anteriores) => (anteriores.length ? [] : anteriores));
        }
      } finally {
        emAndamento = null;
      }
    }
    const primeiraConsulta = window.setTimeout(atualizar, 0);
    const intervalo = window.setInterval(atualizar, 30_000);
    window.addEventListener("focus", atualizar);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      window.clearTimeout(primeiraConsulta);
      window.clearInterval(intervalo);
      window.removeEventListener("focus", atualizar);
      document.removeEventListener("visibilitychange", atualizar);
      emAndamento?.abort();
    };
  }, []);

  const totalNaoVisualizadas = idsAtivas.filter(
    (id) => !visualizadas.has(id),
  ).length;
  return (
    <Contexto.Provider
      value={{ idsAtivas, totalNaoVisualizadas, registrarVisualizacao }}
    >
      {children}
    </Contexto.Provider>
  );
}

export function useVisualizacoesSolicitacoes() {
  return useContext(Contexto);
}
