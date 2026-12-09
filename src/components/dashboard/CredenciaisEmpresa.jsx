"use client";

import { useId, useState } from "react";
import { Copy, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { apiClient } from "@/lib/api/axiosClient";
import { dashboardStyles } from "./DashboardCard";

export default function CredenciaisEmpresa({
  empresa,
  cnpj,
  fechando,
  onOcupado,
  onEditarAcesso,
}) {
  const tituloId = useId();
  const senhaId = useId();
  const avisoId = useId();
  const [estado, setEstado] = useState(empresa.estadoCredencial);
  const [registrando, setRegistrando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [senhaExibida, setSenhaExibida] = useState(null);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const ocupado = fechando || enviando;
  const podeConsultar = estado === "disponivel";
  const podeExibirControle = empresa.acessoConfigurado || podeConsultar;
  const podeRegistrar = estado === "naoRegistrada" && empresa.acessoConfigurado;
  const caminho = `/admin/empresas/${empresa.id}/credenciais`;

  function abrirRegistro() {
    setRegistrando(true);
    setSenhaExibida(null);
    setMensagem("");
    setErro("");
  }

  async function executar(acao, mensagemDeErro) {
    if (ocupado) return;
    setEnviando(true);
    onOcupado(true);
    setErro("");
    setMensagem("");
    try {
      await acao();
    } catch (falha) {
      const resposta = falha.response?.data;
      if (resposta?.estado) {
        setEstado(resposta.estado);
        setSenhaExibida(null);
      }
      setErro(resposta?.mensagem || mensagemDeErro);
    } finally {
      setEnviando(false);
      onOcupado(false);
    }
  }

  function registrar(evento) {
    evento.preventDefault();
    const senha = new FormData(evento.currentTarget).get("senha");
    return executar(async () => {
      const { data } = await apiClient.post(caminho, {
        acao: "registrar",
        senha,
        versao: empresa.versao,
      });
      setEstado(data.estado);
      setRegistrando(false);
      setMensagem("Senha atual registrada para consulta.");
    }, "Não foi possível registrar a senha atual.");
  }

  async function obterSenha() {
    const { data } = await apiClient.post(caminho, { acao: "consultar" });
    return data.senha;
  }

  function alternarVisibilidade() {
    if (senhaExibida) {
      setSenhaExibida(null);
      return;
    }
    return executar(async () => {
      setSenhaExibida(await obterSenha());
    }, "Não foi possível visualizar a senha.");
  }

  function copiar() {
    return executar(async () => {
      const senha = await obterSenha();
      await navigator.clipboard.writeText(senha);
      setMensagem("Senha copiada.");
    }, "Use o ícone de olho para copiar a senha manualmente.");
  }

  const senhaVisivel = Boolean(senhaExibida) && !fechando;
  const IconeVisibilidade = senhaVisivel ? EyeOff : Eye;
  const rotuloVisibilidade = senhaVisivel
    ? "Ocultar senha"
    : "Visualizar senha";
  let aviso;
  if (estado === "indisponivel")
    aviso =
      "Habilite a consulta de senhas neste ambiente para usar o ícone de olho.";
  else if (podeRegistrar)
    aviso =
      "Este cadastro guarda apenas o hash da senha. Registre a senha em uso uma vez, sem alterá-la, para habilitar a consulta.";
  else if (!empresa.ativa)
    aviso = "Ative a empresa em Editar cadastro para redefinir o acesso.";

  return (
    <section
      aria-labelledby={tituloId}
      className="siga-card space-y-4 bg-white/80 p-4"
    >
      <h3
        id={tituloId}
        className="flex items-center gap-2 text-sm font-semibold text-gray-900"
      >
        <KeyRound
          className="h-4 w-4 shrink-0 text-[#0a3d7c]"
          aria-hidden="true"
        />
        Credenciais de acesso
      </h3>
      <dl className="grid gap-3 rounded-lg border border-blue-100 bg-blue-50/60 p-3 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-gray-500">CNPJ de acesso</dt>
          <dd className="mt-1 text-sm font-medium text-gray-900">{cnpj}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs text-gray-500">Senha de acesso</dt>
          <dd className="mt-1 flex min-h-9 items-center gap-2 text-sm font-medium text-gray-900">
            <span id={senhaId} className="min-w-0 flex-1 break-all">
              {senhaVisivel ? (
                <code className="select-all">{senhaExibida}</code>
              ) : podeConsultar ? (
                <>
                  <span aria-hidden="true" className="tracking-wider">
                    ••••••••••••
                  </span>
                  <span className="sr-only">Senha oculta</span>
                </>
              ) : (
                <span className="text-slate-600">
                  {empresa.acessoConfigurado
                    ? "Indisponível para consulta"
                    : "Aguardando configuração"}
                </span>
              )}
            </span>
            {podeExibirControle && (
              <button
                type="button"
                aria-label={rotuloVisibilidade}
                aria-controls={senhaId}
                aria-describedby={aviso ? avisoId : undefined}
                title={
                  podeConsultar
                    ? rotuloVisibilidade
                    : "Senha indisponível para consulta"
                }
                disabled={ocupado || registrando || !podeConsultar}
                onClick={alternarVisibilidade}
                className="siga-controle inline-grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[#0a3d7c] transition-colors hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
              >
                <IconeVisibilidade className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </dd>
        </div>
      </dl>
      {aviso && (
        <p id={avisoId} className="text-xs leading-5 text-slate-600">
          {aviso}
        </p>
      )}
      {registrando ? (
        <form
          aria-label="Registrar senha atual"
          className="space-y-3 rounded-lg border border-gray-200 bg-slate-50/80 p-3"
          onSubmit={registrar}
        >
          <label className="flex max-w-sm flex-col gap-1 text-sm text-gray-700">
            Senha atual da empresa
            <input
              type="password"
              name="senha"
              className="siga-controle min-h-10 rounded-lg px-3"
              autoComplete="off"
              required
              maxLength={72}
              disabled={ocupado}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className={dashboardStyles.primaryAction}
              disabled={ocupado}
            >
              {enviando && (
                <Loader2
                  className="h-4 w-4 motion-safe:animate-spin"
                  aria-hidden="true"
                />
              )}
              {enviando ? "Salvando…" : "Guardar senha atual"}
            </button>
            <button
              type="button"
              className={dashboardStyles.secondaryAction}
              disabled={ocupado}
              onClick={() => setRegistrando(false)}
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          {podeConsultar && (
            <button
              type="button"
              className={dashboardStyles.secondaryAction}
              disabled={ocupado}
              onClick={copiar}
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copiar senha
            </button>
          )}
          {podeRegistrar && (
            <button
              type="button"
              className={dashboardStyles.primaryAction}
              disabled={ocupado}
              onClick={abrirRegistro}
            >
              Registrar senha atual
            </button>
          )}
          <button
            type="button"
            aria-haspopup="dialog"
            className={
              podeRegistrar || podeConsultar
                ? dashboardStyles.secondaryAction
                : dashboardStyles.primaryAction
            }
            disabled={ocupado || !empresa.ativa}
            onClick={onEditarAcesso}
          >
            Redefinir senha
          </button>
        </div>
      )}
      {mensagem && (
        <p role="status" className="text-sm text-emerald-800">
          {mensagem}
        </p>
      )}
      {erro && (
        <p role="alert" className={dashboardStyles.error}>
          {erro}
        </p>
      )}
    </section>
  );
}
