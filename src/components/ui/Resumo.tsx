import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

/**
 * Número de resumo. O valor é o que importa: rótulo pequeno em caixa alta,
 * número grande e sem decoração. Os ícones ficam neutros para não competir
 * com o dado nem espalhar cinco cores diferentes pela tela.
 */
export function Resumo({
  titulo,
  valor,
  destaque,
  icone,
}: {
  titulo: string
  valor: string | number
  destaque?: boolean
  icone?: ReactNode
}) {
  return (
    <div className="rounded-xl border border-line bg-card px-4 py-3.5 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase leading-tight tracking-[0.1em] text-content-muted">
          {titulo}
        </p>
        {icone && (
          <span
            className="shrink-0 text-content-muted [&_svg]:size-4 [&_svg]:text-current"
            aria-hidden
          >
            {icone}
          </span>
        )}
      </div>
      <p
        className={cn(
          'num mt-2 text-2xl font-semibold leading-none tracking-tight',
          destaque ? 'text-danger' : 'text-content',
        )}
      >
        {valor}
      </p>
    </div>
  )
}
