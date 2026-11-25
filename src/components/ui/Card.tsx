import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export function Card({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-xl border border-line bg-card p-5 shadow-card transition-all duration-300 hover:border-primary/25 hover:shadow-card-hover',
        className,
      )}
    >
      {children}
    </div>
  )
}

/**
 * Cabeçalho de página. O h1 é o topo da hierarquia tipográfica do sistema;
 * tudo o que vem abaixo (resumos, filtros, tabelas) é conteúdo subordinado.
 * `sobre` situa a página dentro do menu (Operação, Cadastros, Sistema) e
 * `descricao` responde "o que eu faço aqui?" antes dos controles.
 */
export function TituloSecao({
  children,
  acao,
  descricao,
  sobre,
}: {
  children: ReactNode
  acao?: ReactNode
  descricao?: string
  sobre?: string
}) {
  return (
    <header className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {sobre && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted">
            {sobre}
          </p>
        )}
        <h1
          className={cn(
            'text-2xl font-semibold tracking-tight text-content sm:text-[26px]',
            sobre && 'mt-1',
          )}
        >
          {children}
        </h1>
        {descricao && (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-content-muted">
            {descricao}
          </p>
        )}
      </div>
      {acao && <div className="flex shrink-0 flex-wrap items-center gap-2">{acao}</div>}
    </header>
  )
}
