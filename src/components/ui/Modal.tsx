import { useId, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../../lib/cn'
import { useDialogoFoco } from '../../lib/dialogo'

interface ModalProps {
  aberto: boolean
  aoFechar: () => void
  titulo: string
  children: ReactNode
  rodape?: ReactNode
  largo?: boolean
  extraLargo?: boolean
}

export function Modal({ aberto, aoFechar, titulo, children, rodape, largo, extraLargo }: ModalProps) {
  const tituloId = useId()
  const caixaRef = useDialogoFoco<HTMLDivElement>(aberto, aoFechar)

  if (!aberto) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={tituloId}
    >
      <div
        className="anim-fade-in absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={aoFechar}
      />
      <div
        ref={caixaRef}
        tabIndex={-1}
        className={cn(
          'anim-scale-in relative z-10 flex max-h-[90vh] w-full flex-col rounded-xl bg-surface shadow-2xl outline-none',
          extraLargo ? 'max-w-4xl' : largo ? 'max-w-2xl' : 'max-w-lg',
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id={tituloId} className="text-base font-semibold text-content">
            {titulo}
          </h2>
          <button
            type="button"
            onClick={aoFechar}
            className="rounded-lg p-1 text-content-muted transition-colors hover:bg-surface-2 hover:text-content"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {rodape && (
          <div className="flex justify-end gap-2 border-t border-line px-5 py-4">
            {rodape}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
