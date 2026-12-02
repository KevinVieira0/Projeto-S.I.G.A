"use client";

import {
  ChevronDown,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Columns3,
  ListFilter,
  X,
} from "lucide-react";
import { DashboardCardFooter, dashboardStyles } from "./DashboardCard";

export function BuscaTabela({
  valor,
  alterar,
  rotulo,
  placeholder,
  maxLength,
  campoRef,
}) {
  return (
    <div className="relative min-w-0 basis-full sm:min-w-[180px] sm:max-w-sm sm:flex-1">
      <ListFilter
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
      />
      <input
        ref={campoRef}
        aria-label={rotulo}
        value={valor}
        onChange={(evento) => alterar(evento.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        className={dashboardStyles.searchField}
      />
      {valor && (
        <button
          type="button"
          onClick={() => alterar("")}
          aria-label="Limpar busca"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-blue-600"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function MenuColunasTabela({ colunas, visibilidade, alternar, grupo }) {
  return (
    <details name={grupo} className="siga-menu-expansivel sm:relative">
      <summary
        className={`siga-cabecalho-expansivel cursor-pointer ${dashboardStyles.secondaryAction}`}
      >
        <Columns3 className="h-4 w-4" aria-hidden="true" />
        Colunas
        <ChevronDown className="siga-seta-expansao" aria-hidden="true" />
      </summary>
      <div className="siga-card siga-vidro-elevado absolute inset-x-0 top-full z-30 mt-2 p-2 sm:right-auto sm:min-w-48">
        <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Exibir colunas
        </p>
        {colunas.map(({ key, label, alwaysVisible }) => (
          <label
            key={key}
            className={`flex items-center gap-2 rounded-md px-2 py-2 text-sm ${alwaysVisible ? "cursor-not-allowed text-gray-500" : "cursor-pointer text-gray-700 hover:bg-gray-50"}`}
          >
            <input
              type="checkbox"
              checked={visibilidade[key]}
              disabled={alwaysVisible}
              onChange={() => alternar(key)}
              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            {label}
          </label>
        ))}
      </div>
    </details>
  );
}

export function PaginacaoTabela({
  pagina,
  tamanho,
  tamanhos,
  total,
  mudarPagina,
  mudarTamanho,
  carregando = false,
}) {
  const ultima = Math.max(1, Math.ceil(total / tamanho));
  const atual = Math.min(pagina, ultima);
  const inicio = total ? (atual - 1) * tamanho + 1 : 0;
  const fim = Math.min(atual * tamanho, total);
  const botoes = [
    {
      rotulo: "Primeira página",
      destino: 1,
      desativado: atual <= 1,
      Icone: ChevronFirst,
    },
    {
      rotulo: "Página anterior",
      destino: atual - 1,
      desativado: atual <= 1,
      Icone: ChevronLeft,
    },
    {
      rotulo: "Próxima página",
      destino: atual + 1,
      desativado: atual >= ultima,
      Icone: ChevronRight,
    },
    {
      rotulo: "Última página",
      destino: ultima,
      desativado: atual >= ultima,
      Icone: ChevronLast,
    },
  ];
  return (
    <DashboardCardFooter className="flex-col lg:flex-row lg:justify-between">
      <label className="flex items-center gap-2 text-sm text-gray-500">
        Linhas por página
        <select
          value={tamanho}
          onChange={(evento) => mudarTamanho(Number(evento.target.value))}
          className="siga-controle siga-acao h-9 rounded-lg px-2 text-sm text-gray-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
        >
          {tamanhos.map((opcao) => (
            <option key={opcao} value={opcao}>
              {opcao}
            </option>
          ))}
        </select>
      </label>
      <div className="text-sm text-gray-500" aria-live="polite">
        <span className="font-medium text-gray-800">
          {inicio}-{fim}
        </span>{" "}
        de <span className="font-medium text-gray-800">{total}</span>
      </div>
      <nav aria-label="Paginação da tabela" className="flex items-center gap-1">
        {botoes.map(({ rotulo, destino, desativado, Icone }) => (
          <button
            key={rotulo}
            type="button"
            aria-label={rotulo}
            title={rotulo}
            disabled={carregando || desativado}
            onClick={() => mudarPagina(destino)}
            className={dashboardStyles.pageAction}
          >
            <Icone className="h-4 w-4" aria-hidden="true" />
          </button>
        ))}
      </nav>
    </DashboardCardFooter>
  );
}
