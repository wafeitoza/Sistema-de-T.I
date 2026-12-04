import { useState } from 'react'
import { Botao } from '../../components/ui/Botao'
import { AreaTexto, Entrada, Selecao } from '../../components/ui/Campos'
import { Modal } from '../../components/ui/Modal'
import { modoSupabase } from '../../data/client'
import { lerColecao } from '../../data/repository'
import { notificarAberturaChamado } from '../../lib/gmail'
import { useAuthStore } from '../../store/auth'
import { PRIORIDADES_CHAMADO, useChamadosStore } from '../../store/chamados'
import { useUiStore } from '../../store/ui'
import type { PrioridadeChamado, Usuario } from '../../types'

const TOM_PRIORIDADE: Record<string, string> = {
  Crítica: ' · crítica',
  Alta: ' · alta',
  Média: '',
  Baixa: ' · baixa',
}

export function ChamadoFormModal({
  aberto,
  aoFechar,
  aoCriar,
}: {
  aberto: boolean
  aoFechar: () => void
  /** Chamado depois de criar — a página usa para garantir que ele apareça na lista. */
  aoCriar?: () => void
}) {
  const { abrir, vincularThread } = useChamadosStore()
  const notificar = useUiStore((s) => s.notificar)
  const usuario = useAuthStore((s) => s.usuario)

  const [assunto, setAssunto] = useState('')
  const [descricao, setDescricao] = useState('')
  const [solicitante, setSolicitante] = useState(usuario?.email ?? '')
  const [prioridade, setPrioridade] = useState<PrioridadeChamado>('Média')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  // Quem atende é quem está logado: abrir chamado para si mesmo é o caso
  // comum (a TI registra o pedido que recebeu por telefone ou na porta).
  const atendentes = lerColecao<Usuario>('USUARIOS')
    .filter((u) => u.status === 'Ativo' && u.perfil !== 'Visualizador')
    .map((u) => ({ valor: u.email, rotulo: `${u.nome} (${u.perfil})` }))

  async function enviar() {
    if (enviando) return
    let chamadoId: string | undefined
    const assuntoLimpo = assunto.trim()
    const descricaoLimpa = descricao.trim()
    const solicitanteLimpo = solicitante.trim().toLowerCase()

    // Qualquer falha vira mensagem visível no modal: antes, erro de validação
    // que não fosse do assunto era gravado em `erro` mas nunca renderizado —
    // o modal ficava aberto sem nenhum aviso e parecia "não funcionar".
    try {
      const r = abrir({ assunto, descricao, solicitante, prioridade })
      if (!r.ok) {
        setErro(r.erro ?? 'Não foi possível abrir o chamado.')
        return
      }
      chamadoId = r.id
    } catch (e) {
      console.error('[chamados] falha ao abrir chamado:', e)
      setErro('Não foi possível abrir o chamado. Tente novamente.')
      return
    }

    if (modoSupabase && chamadoId) {
      setEnviando(true)
      const envio = await notificarAberturaChamado({
        chamadoId,
        assunto: assuntoLimpo,
        descricao: descricaoLimpa || undefined,
        solicitante: solicitanteLimpo,
        prioridade,
      })
      setEnviando(false)

      if (envio.ok && envio.dados?.enviado) {
        if (envio.dados.threadId) vincularThread(chamadoId, String(envio.dados.threadId))
        notificar('sucesso', `Chamado ${chamadoId} aberto e e-mail enviado para ${solicitanteLimpo}.`)
      } else if (envio.ok && envio.dados?.motivo === 'desconectado') {
        notificar('sucesso', `Chamado ${chamadoId} aberto (Gmail não conectado — e-mail não enviado).`)
      } else {
        notificar(
          'erro',
          `Chamado ${chamadoId} aberto, mas o e-mail não foi enviado: ${envio.erro ?? 'falha no Gmail'}`,
        )
      }
    } else {
      notificar('sucesso', 'Chamado aberto.')
    }

    setAssunto('')
    setDescricao('')
    setErro('')
    aoFechar()
    aoCriar?.()
  }

  return (
    <Modal
      aberto={aberto}
      aoFechar={aoFechar}
      titulo="Novo chamado"
      rodape={
        <>
          <Botao variante="secundario" disabled={enviando} onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao type="submit" form="form-novo-chamado" disabled={enviando}>
            {enviando ? 'Abrindo…' : 'Abrir chamado'}
          </Botao>
        </>
      }
    >
      <form
        id="form-novo-chamado"
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          void enviar()
        }}
      >
        {erro && (
          <p
            role="alert"
            className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs font-medium text-danger"
          >
            {erro}
          </p>
        )}
        <Entrada
          label="Assunto"
          value={assunto}
          onChange={(e) => setAssunto(e.target.value)}
          placeholder="Ex.: notebook não liga"
        />
        <AreaTexto
          label="Descrição"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          rows={4}
          placeholder="O que aconteceu, quando começou, o que já foi tentado…"
        />
        <Entrada
          label="E-mail de quem solicita"
          type="email"
          value={solicitante}
          onChange={(e) => setSolicitante(e.target.value)}
          placeholder="fulano@empresa.com"
        />
        <Selecao
          label="Prioridade"
          value={prioridade}
          onChange={(e) => setPrioridade(e.target.value as PrioridadeChamado)}
          opcoes={PRIORIDADES_CHAMADO.map((p) => ({ valor: p, rotulo: `${p}${TOM_PRIORIDADE[p]}` }))}
        />
        {atendentes.length > 0 && (
          <p className="text-xs text-content-muted">
            Ao abrir o chamado, um e-mail é enviado ao solicitante se o Gmail estiver conectado.
          </p>
        )}
      </form>
    </Modal>
  )
}
