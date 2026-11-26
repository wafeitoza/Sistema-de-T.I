import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/cn'

interface FiltroChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** O chip selecionado — vira o pill preto e recebe `aria-pressed`. */
  ativo: boolean
  children: ReactNode
}

/**
 * Chip de filtro (status, aba, categoria).
 *
 * O estado ativo é o pill preto da identidade Tenzen — o mesmo token `action`
 * dos botões, que se inverte no modo escuro. `aria-pressed` diz ao leitor de
 * tela que o chip é um botão de liga/desliga e qual lado está ligado.
 */
export function FiltroChip({ ativo, children, className, ...resto }: FiltroChipProps) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      className={cn(
        'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
        ativo
          ? 'bg-action text-action-text'
          : 'border border-line bg-surface text-content-muted hover:text-content',
        className,
      )}
      {...resto}
    >
      {children}
    </button>
  )
}
