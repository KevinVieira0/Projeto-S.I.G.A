"use client";

import { useId, useRef, useState } from "react";
import { FolderOpen, Upload } from "lucide-react";
import { apiClient } from "@/lib/api/axiosClient";
import { estilosEmpresa } from "./base";

export default function EnvioContratoEmpresa({
  caminho,
  versao,
  contratado,
  onOcupado,
  onEnviado,
  onConflito,
}) {
  const [arquivo, setArquivo] = useState(null);
  const [confirmado, setConfirmado] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const envioRef = useRef(null);
  const entradaRef = useRef(null);
  const enviandoRef = useRef(false);
  const campoId = useId();
  function selecionar(evento) {
    const proximo = evento.currentTarget.files?.[0];
    if (!proximo) return;
    evento.currentTarget.value = "";
    setConfirmado(false);
    setErro("");
    setArquivo(null);
    envioRef.current = null;
    if (proximo.size === 0 || proximo.size > 5 * 1024 * 1024) {
      setErro("Selecione um arquivo de até 5 MB.");
      return;
    }
    if (!globalThis.crypto?.randomUUID) {
      setErro(
        "Abra o S.I.G.A. pelo endereço HTTPS ou localhost para preparar o envio.",
      );
      return;
    }
    envioRef.current = globalThis.crypto.randomUUID();
    setArquivo(proximo);
  }
  async function enviar(evento) {
    evento.preventDefault();
    if (!arquivo || !confirmado || enviandoRef.current) return;
    enviandoRef.current = true;
    setSalvando(true);
    onOcupado(true);
    setErro("");
    const formulario = new FormData();
    formulario.append("arquivo", arquivo);
    formulario.append("versao", versao);
    formulario.append("envioId", envioRef.current);
    formulario.append("confirmado", "true");
    try {
      const { data } = await apiClient.post(`${caminho}/contrato`, formulario, {
        headers: { "Content-Type": undefined },
      });
      setArquivo(null);
      setConfirmado(false);
      envioRef.current = null;
      onEnviado(data);
    } catch (falha) {
      const mensagem =
        falha.response?.data?.mensagem ||
        "Não foi possível enviar. Tente novamente com o mesmo arquivo.";
      if (falha.response?.status === 409) onConflito(mensagem);
      else setErro(mensagem);
    } finally {
      enviandoRef.current = false;
      setSalvando(false);
      onOcupado(false);
    }
  }
  return (
    <form
      onSubmit={enviar}
      className="siga-card siga-card-empresa space-y-4 bg-white/80 p-4"
    >
      <div>
        <h4 className="text-sm font-semibold text-slate-900">
          {contratado
            ? "Substituir comprovante"
            : "Anexar contrato e concluir contratação"}
        </h4>
        <p
          id={`${campoId}-ajuda`}
          className="mt-2 text-xs leading-5 text-slate-600"
        >
          {contratado
            ? "Envie o arquivo corrigido. A versão anterior continuará no histórico."
            : "Ao enviar, o aluno será marcado como empregado e o comprovante ficará disponível para o SENAI."}{" "}
          PDF, JPG ou PNG de até 5 MB.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={entradaRef}
          id={campoId}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={selecionar}
          disabled={salvando}
          hidden
        />
        <button
          type="button"
          className={estilosEmpresa.secundario}
          aria-describedby={`${campoId}-ajuda ${campoId}-arquivo`}
          disabled={salvando}
          onClick={() => entradaRef.current?.click()}
        >
          <FolderOpen className="h-4 w-4" aria-hidden="true" />
          Selecionar contrato
        </button>
        <p
          id={`${campoId}-arquivo`}
          role="status"
          className="min-w-0 break-all text-xs text-slate-600"
        >
          {arquivo ? (
            <>
              <strong>{arquivo.name}</strong> ·{" "}
              {salvando ? "Enviando" : "Selecionado, aguardando envio"}
            </>
          ) : (
            "Nenhum arquivo selecionado"
          )}
        </p>
      </div>
      <label className="flex items-start gap-3 text-sm leading-6 text-slate-700">
        <input
          type="checkbox"
          checked={confirmado}
          onChange={(e) => setConfirmado(e.target.checked)}
          disabled={salvando}
          className="mt-1 h-4 w-4 shrink-0 accent-orange-600"
        />
        Declaro que o arquivo comprova a contratação deste aluno pela empresa.
      </label>
      {erro && (
        <p role="alert" className="text-sm text-red-700">
          {erro}
        </p>
      )}
      <button
        type="submit"
        disabled={!arquivo || !confirmado || salvando}
        className={estilosEmpresa.primario}
      >
        <Upload className="h-4 w-4" />
        {salvando
          ? "Enviando…"
          : contratado
            ? "Enviar nova versão"
            : "Enviar e concluir contratação"}
      </button>
    </form>
  );
}
