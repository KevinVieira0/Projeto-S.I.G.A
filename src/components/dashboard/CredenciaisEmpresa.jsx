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
  onRedefinida,
}) {
  const tituloId = useId();
  const senhaId = useId();
  const avisoId = useId();
  const [estado, setEstado] = useState(empresa.estadoCredencial);
  const [formulario, setFormulario] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [senhaGerada, setSenhaGerada] = useState(null);
  const [senhaExibida, setSenhaExibida] = useState(null);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const ocupado = fechando || enviando;
  const senhaDaTroca =
    senhaGerada && senhaGerada.versao === empresa.versao
      ? senhaGerada.senhaProvisoria
      : null;
  const podeConsultar = estado === "disponivel" || Boolean(senhaDaTroca);
  const podeExibirControle = empresa.acessoConfigurado || podeConsultar;
  const podeRegistrar = estado === "naoRegistrada" && empresa.acessoConfigurado;
  const caminho = `/admin/empresas/${empresa.id}/credenciais`;
  const registrando = formulario === "registrar";

  function abrirFormulario(acao) {
    setFormulario(acao);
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
      if (falha.response?.status === 409) {
        setSenhaExibida(null);
        setSenhaGerada(null);
      }
      setErro(resposta?.mensagem || mensagemDeErro);
    } finally {
      setEnviando(false);
      onOcupado(false);
    }
  }

  function salvar(evento) {
    evento.preventDefault();
    if (registrando) {
      const senha = new FormData(evento.currentTarget).get("senha");
      return executar(async () => {
        const { data } = await apiClient.post(caminho, {
          acao: "registrar",
          senha,
          versao: empresa.versao,
        });
        setEstado(data.estado);
        setFormulario(null);
        setMensagem("Senha atual registrada para consulta.");
      }, "Não foi possível registrar a senha atual.");
    }
    return executar(async () => {
      const { data } = await apiClient.patch(caminho, {
        confirmado: true,
        versao: empresa.versao,
      });
      setEstado(data.consultaDisponivel ? "disponivel" : "indisponivel");
      setSenhaGerada(data.consultaDisponivel ? null : data);
      setFormulario(null);
      onRedefinida(data.versao);
      setMensagem("Nova senha salva.");
    }, "Não foi possível redefinir a senha.");
  }

  async function obterSenha() {
    if (senhaDaTroca) return senhaDaTroca;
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
  if (senhaDaTroca) aviso = "Copie a senha gerada antes de fechar o perfil.";
  else if (estado === "indisponivel")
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
                disabled={ocupado || Boolean(formulario) || !podeConsultar}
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
      {formulario ? (
        <form
          aria-label={
            registrando
              ? "Registrar senha atual"
              : "Confirmar redefinição de senha"
          }
          className="space-y-3 rounded-lg border border-gray-200 bg-slate-50/80 p-3"
          onSubmit={salvar}
        >
          {registrando ? (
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
          ) : (
            <p className="text-sm text-gray-700">
              A nova senha substituirá a atual e encerrará as sessões da
              empresa.
            </p>
          )}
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
              {enviando
                ? "Salvando…"
                : registrando
                  ? "Guardar senha atual"
                  : "Confirmar redefinição"}
            </button>
            <button
              type="button"
              className={dashboardStyles.secondaryAction}
              disabled={ocupado}
              onClick={() => setFormulario(null)}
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
              onClick={() => abrirFormulario("registrar")}
            >
              Registrar senha atual
            </button>
          )}
          <button
            type="button"
            className={
              podeRegistrar || podeConsultar
                ? dashboardStyles.secondaryAction
                : dashboardStyles.primaryAction
            }
            disabled={ocupado || !empresa.ativa}
            onClick={() => abrirFormulario("redefinir")}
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
