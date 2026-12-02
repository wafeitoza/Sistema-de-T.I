import { useEffect, useRef, useState } from 'react'

/** Elementos que participam da ordem natural de tabulação. */
const FOCAVEIS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Diálogos abertos, do mais antigo para o mais recente. Só o último responde a
 * Esc/Tab — se a busca global abrir por cima de um modal, fechar com Esc não
 * fecha os dois de uma vez.
 */
const pilha: HTMLElement[] = []

/**
 * Prende o foco dentro de um diálogo enquanto ele está aberto e devolve o foco
 * ao gatilho ao fechar.
 *
 * - Entra no diálogo só se ninguém dentro dele já tiver foco (preserva o
 *   `autoFocus` de campos de busca, por exemplo).
 * - Tab/Shift+Tab circulam apenas pelos controles visíveis do diálogo.
 * - Esc chama `aoFechar`, quando o diálogo é o do topo da pilha.
 *
 * Devolve um *callback ref* para pôr no contêiner do diálogo — assim o foco
 * funciona mesmo quando o conteúdo do modal chega depois de ele abrir.
 */
export function useDialogoFoco<T extends HTMLElement>(
  aberto: boolean,
  aoFechar?: () => void,
) {
  const [caixa, setCaixa] = useState<T | null>(null)
  const fecharRef = useRef(aoFechar)

  // "Ref mais recente": o handler de teclado é registrado uma vez e precisa
  // chamar o `aoFechar` atual. Escrever no ref dentro de um efeito mantém o
  // render puro — a atribuição direta durante o render era o que o lint
  // apontava (e podia entregar um callback de um render descartado).
  useEffect(() => {
    fecharRef.current = aoFechar
  }, [aoFechar])

  useEffect(() => {
    if (!aberto || !caixa) return

    const anterior =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    pilha.push(caixa)
    if (!caixa.contains(document.activeElement)) caixa.focus()

    const focaveis = () =>
      Array.from(caixa.querySelectorAll<HTMLElement>(FOCAVEIS)).filter(
        (el) => el.offsetParent !== null,
      )

    function aoTeclar(e: KeyboardEvent) {
      if (pilha[pilha.length - 1] !== caixa) return

      if (e.key === 'Escape') {
        e.preventDefault()
        fecharRef.current?.()
        return
      }
      if (e.key !== 'Tab') return

      const lista = focaveis()
      if (lista.length === 0) {
        e.preventDefault()
        caixa.focus()
        return
      }

      const primeiro = lista[0]
      const ultimo = lista[lista.length - 1]
      const atual = document.activeElement

      if (atual === caixa || !caixa.contains(atual)) {
        e.preventDefault()
        ;(e.shiftKey ? ultimo : primeiro).focus()
      } else if (e.shiftKey && atual === primeiro) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && atual === ultimo) {
        e.preventDefault()
        primeiro.focus()
      }
    }

    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('keydown', aoTeclar)
      const indice = pilha.lastIndexOf(caixa)
      if (indice >= 0) pilha.splice(indice, 1)
      if (anterior && document.contains(anterior)) {
        anterior.focus({ preventScroll: true })
      }
    }
  }, [aberto, caixa])

  return setCaixa
}

/** Duração da animação de saída dos diálogos — casada com `.anim-*-out`. */
const DURACAO_SAIDA = 180

/**
 * Mantém o diálogo montado por mais uns instantes depois que `aberto` vira
 * `false`, para a animação de fade terminar. Quem decide o que aparece na tela
 * é `aberto`; o valor devolvido só controla a montagem.
 *
 * Com `prefers-reduced-motion` a desmontagem é imediata (o CSS já zera a animação,
 * mas não faria sentido esperar 180ms por um fade que não acontece).
 */
export function usePresenca(aberto: boolean) {
  const [montado, setMontado] = useState(aberto)
  const semAnimacao =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // Abrir aparece na hora; fechar sem animação também. Os dois são derivados
  // da prop e por isso se ajustam no render (padrão do React para estado
  // derivado), em vez de um efeito que dispara render em cascata.
  if (aberto && !montado) setMontado(true)
  if (!aberto && montado && semAnimacao) setMontado(false)

  useEffect(() => {
    if (aberto || !montado || semAnimacao) return
    const id = window.setTimeout(() => setMontado(false), DURACAO_SAIDA)
    return () => window.clearTimeout(id)
  }, [aberto, montado, semAnimacao])

  return montado
}

let travamentos = 0
let overflowAnterior = ''
let paddingAnterior = ''

/**
 * Trava o scroll da página enquanto um diálogo está aberto. O padding
 * compensa a barra de rolagem que some, para o conteúdo não dar um pulo
 * lateral. A contagem lida com dois diálogos abertos ao mesmo tempo.
 */
export function useTravaScroll(ativo: boolean) {
  useEffect(() => {
    if (!ativo) return

    if (travamentos === 0) {
      const body = document.body
      overflowAnterior = body.style.overflow
      paddingAnterior = body.style.paddingRight
      const barra = window.innerWidth - document.documentElement.clientWidth
      body.style.overflow = 'hidden'
      if (barra > 0) body.style.paddingRight = `${barra}px`
    }
    travamentos += 1

    return () => {
      travamentos -= 1
      if (travamentos === 0) {
        document.body.style.overflow = overflowAnterior
        document.body.style.paddingRight = paddingAnterior
      }
    }
  }, [ativo])
}
