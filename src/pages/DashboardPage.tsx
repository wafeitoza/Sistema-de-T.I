import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Box,
  CalendarClock,
  LifeBuoy,
  Mail,
  Package,
  Wrench,
} from 'lucide-react'
import { Badge, BadgeStatus } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { Reveal } from '../components/ui/Reveal'
import { cn } from '../lib/cn'
import { tomPrioridade } from '../components/ui/tom'
import { diasAte, formatarData } from '../lib/format'
import { podeAcessarRota, podeEditar } from '../lib/permissions'
import { statusEstoque } from '../store/estoque'
import { useAtivosStore } from '../store/ativos'
import { useAuthStore } from '../store/auth'
import { useChamadosStore } from '../store/chamados'
import { useEstoqueStore } from '../store/estoque'
import { useManutencoesStore } from '../store/manutencao'
import { useSolicitacoesStore } from '../store/solicitacoes'
import type { Ativo, Chamado, StatusAtivo, StatusChamado } from '../types'

const ORDEM_STATUS_ATIVO: StatusAtivo[] = ['Ativo', 'Manutenção', 'Inativo', 'Descartado']

const COR_STATUS_ATIVO: Record<StatusAtivo, string> = {
  Ativo: '#34c759',
  Inativo: '#8e8e93',
  Manutenção: '#ff9500',
  Descartado: '#ff3b30',
}

function Metrica({
  icone,
  titulo,
  valor,
  detalhe,
  tom,
  barra,
  progresso,
}: {
  icone: React.ReactNode
  titulo: string
  valor: string | number
  detalhe: string
  tom: string
  barra: string
  progresso: number
}) {
  const [largura, setLargura] = useState(0)
  const pct = Math.min(100, Math.max(0, Math.round(progresso * 100)))

  useEffect(() => {
    const t = setTimeout(() => setLargura(pct), 180)
    return () => clearTimeout(t)
  }, [pct])

  return (
    <div className="h-full rounded-xl border border-line bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-content-muted">
            {titulo}
          </p>
          <p className="num mt-2 text-[30px] font-semibold leading-none tracking-tight text-content">
            {valor}
          </p>
        </div>
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 dark:bg-surface-3 ${tom}`}
        >
          {icone}
        </span>
      </div>
      <div className="mt-4 flex items-center justify-between text-xs text-content-muted">
        <span className="truncate">{detalhe}</span>
        <span className="num ml-2 shrink-0 font-semibold text-content">{pct}%</span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-3">
        <div
          className={`h-full rounded-full bg-gradient-to-r transition-[width] duration-1000 ease-out ${barra}`}
          style={{ width: `${largura}%` }}
        />
      </div>
    </div>
  )
}

/** Barras e lista: o usuário vê a composição do parque sem abrir Relatórios. */
function DistribuicaoAtivos({
  ativos,
  podeAbrir,
}: {
  ativos: Ativo[]
  podeAbrir: boolean
}) {
  const total = ativos.length
  const linhas = ORDEM_STATUS_ATIVO.map((status) => {
    const valor = ativos.filter((a) => a.status === status).length
    const pct = total ? Math.round((valor / total) * 100) : 0
    return { status, valor, pct }
  })

  return (
    <Card>
      <CabecalhoLista
        icone={<Box size={16} className="text-success" />}
        titulo="Ativos por status"
        detalhe={
          total > 0
            ? `${total} cadastrado${total === 1 ? '' : 's'}`
            : 'Nenhum ativo cadastrado'
        }
        cor="bg-success/15"
        link={podeAbrir ? '/ativos' : undefined}
        rotuloLink={podeAbrir ? 'Ver ativos' : undefined}
      />
      {total === 0 ? (
        <p className="py-4 text-sm text-content-muted">
          Cadastre o primeiro equipamento para ver a distribuição aqui.
        </p>
      ) : (
        <>
          <div
            className="flex h-3 overflow-hidden rounded-full bg-surface-3"
            role="img"
            aria-label={linhas.map((l) => `${l.status}: ${l.valor} (${l.pct}%)`).join(', ')}
          >
            {linhas.map((l) =>
              l.valor === 0 ? null : (
                <div
                  key={l.status}
                  className="h-full"
                  style={{
                    width: `${(l.valor / total) * 100}%`,
                    backgroundColor: COR_STATUS_ATIVO[l.status],
                  }}
                />
              ),
            )}
          </div>
          <ul className="mt-3 grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-4">
            {linhas.map((l) => {
              const classe =
                'flex items-center justify-between gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-surface-2'
              const conteudo = (
                <>
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: COR_STATUS_ATIVO[l.status] }}
                      aria-hidden
                    />
                    <span className="truncate text-sm text-content">{l.status}</span>
                  </span>
                  <span className="shrink-0 text-sm">
                    <span className="font-semibold text-content">{l.valor}</span>
                    <span className="ml-2 text-xs text-content-muted">{l.pct}%</span>
                  </span>
                </>
              )
              return (
                <li key={l.status}>
                  {podeAbrir ? (
                    <Link
                      to={`/ativos?status=${encodeURIComponent(l.status)}`}
                      className={classe}
                    >
                      {conteudo}
                    </Link>
                  ) : (
                    <div className={classe}>{conteudo}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Card>
  )
}

function CabecalhoLista({
  icone,
  titulo,
  detalhe,
  cor,
  link,
  rotuloLink,
}: {
  icone: React.ReactNode
  titulo: string
  detalhe: string
  cor: string
  /** Sem link quando o perfil não pode abrir a rota (ex.: Visualizador). */
  link?: string
  rotuloLink?: string
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cor}`}
        >
          {icone}
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold leading-tight text-content">{titulo}</h2>
          <p className="truncate text-xs text-content-muted">{detalhe}</p>
        </div>
      </div>
      {link && rotuloLink && (
        <Link
          to={link}
          className="shrink-0 text-xs font-semibold text-primary transition-colors hover:text-primary-dark hover:underline"
        >
          {rotuloLink} →
        </Link>
      )}
    </div>
  )
}

/** Ordem da fila: o que ninguém olhou vem primeiro. */
const ORDEM_STATUS_CHAMADO: Record<StatusChamado, number> = {
  Aberto: 0,
  'Em atendimento': 1,
  'Aguardando usuário': 2,
  Resolvido: 3,
  Cancelado: 4,
}

/**
 * Item da faixa "Precisa de atenção" — o que está urgentemente errado,
 * já com o link para a lista filtrada.
 */
function ItemAtencao({
  icone,
  rotulo,
  quantidade,
  detalhe,
  para,
  tom,
}: {
  icone: React.ReactNode
  rotulo: string
  quantidade: number
  detalhe: string
  para: string
  tom: 'danger' | 'warning'
}) {
  return (
    <Link
      to={para}
      className="group flex items-center gap-3 rounded-xl border border-line bg-card px-4 py-3 transition-colors hover:border-primary/40 hover:bg-surface-2"
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
          tom === 'danger' ? 'bg-danger/15 text-danger' : 'bg-warning/15 text-warning'
        }`}
      >
        {icone}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="num text-lg font-semibold leading-none text-content">
            {quantidade}
          </span>
          <span className="truncate text-sm font-medium text-content">{rotulo}</span>
        </span>
        <span className="mt-0.5 block truncate text-xs text-content-muted">{detalhe}</span>
      </span>
      <ArrowRight
        size={15}
        className="shrink-0 text-content-muted transition-transform group-hover:translate-x-0.5 group-hover:text-content"
      />
    </Link>
  )
}

function CardChamado({ chamado, para }: { chamado: Chamado; para?: string }) {
  const conteudo = (
    <Card className="h-full p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-xs font-semibold text-content-muted">
          {chamado.id}
        </span>
        {chamado.origem === 'E-mail' && (
          <span
            className="flex shrink-0 items-center gap-1 text-[10px] font-medium text-content-muted"
            title="Veio da sincronização com o e-mail"
          >
            <Mail size={11} /> e-mail
          </span>
        )}
      </div>
      <p className="mt-1.5 line-clamp-2 text-sm font-semibold text-content">
        {chamado.assunto}
      </p>
      <p className="mt-0.5 truncate text-xs text-content-muted">{chamado.solicitante}</p>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <Badge tom={tomPrioridade(chamado.prioridade)}>{chamado.prioridade}</Badge>
        <BadgeStatus status={chamado.status} />
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5 text-[11px] text-content-muted">
        <span className="truncate">{chamado.atribuidoA ?? 'Sem responsável'}</span>
        <span className="shrink-0">{formatarData(chamado.criadoEm)}</span>
      </div>
    </Card>
  )
  return para ? (
    <Link to={para} className="block h-full">
      {conteudo}
    </Link>
  ) : (
    conteudo
  )
}

export function DashboardPage() {
  const usuario = useAuthStore((s) => s.usuario)
  const { ativos } = useAtivosStore()
  const { itens } = useEstoqueStore()
  const { manutencoes } = useManutencoesStore()
  const { solicitacoes } = useSolicitacoesStore()
  const { chamados } = useChamadosStore()

  const ativosAtivos = ativos.filter((a) => a.status === 'Ativo')
  const itensRisco = itens.filter((i) => statusEstoque(i) !== 'Normal')
  const manutencoesAbertas = manutencoes.filter(
    (m) => m.status === 'Agendada' || m.status === 'Em Execução',
  )
  const manutencoesProximas = manutencoesAbertas.filter((m) => {
    const dias = diasAte(m.dataAgendada)
    return dias !== null && dias <= 5
  })
  const solicitacoesPendentes = solicitacoes.filter((s) => s.status === 'Enviada')

  // 'Em aberto' = ainda não resolvido nem cancelado — o resto é história.
  const chamadosAbertos = chamados.filter(
    (c) => c.status !== 'Resolvido' && c.status !== 'Cancelado',
  )
  const chamadosCriticos = chamadosAbertos.filter((c) => c.prioridade === 'Crítica')
  const chamadosOrdenados = [...chamados].sort(
    (a, b) =>
      (ORDEM_STATUS_CHAMADO[a.status] ?? 9) - (ORDEM_STATUS_CHAMADO[b.status] ?? 9) ||
      (a.atualizadoEm < b.atualizadoEm ? 1 : -1),
  )
  // Visualizador lê a fila no dashboard (mesmo RLS), mas não abre a rota.
  const verFilaChamados = usuario ? podeAcessarRota('/chamados', usuario.perfil) : false

  const verSolicitacoes = usuario && podeAcessarRota('/solicitacoes', usuario.perfil)
  const verAtivos = usuario ? podeAcessarRota('/ativos', usuario.perfil) : false
  const edita = usuario ? podeEditar(usuario.perfil) : false

  // A faixa de atenção só aparece quando há algo concreto a fazer — e só
  // mostra o que o perfil atual pode acessar.
  const itensAtencao = [
    chamadosCriticos.length > 0 && verFilaChamados
      ? {
          icone: <LifeBuoy size={16} />,
          rotulo: 'chamado(s) crítico(s)',
          quantidade: chamadosCriticos.length,
          detalhe: 'Prioridade máxima na fila de atendimento',
          para: '/chamados?status=Aberto',
          tom: 'danger' as const,
        }
      : null,
    itensRisco.length > 0
      ? {
          icone: <Package size={16} />,
          rotulo: 'item(ns) de estoque em risco',
          quantidade: itensRisco.length,
          detalhe: 'No limite ou abaixo do mínimo cadastrado',
          para: '/estoque?risco=1',
          tom: 'warning' as const,
        }
      : null,
    manutencoesProximas.length > 0
      ? {
          icone: <Wrench size={16} />,
          rotulo: 'manutenção(ões) vencendo',
          quantidade: manutencoesProximas.length,
          detalhe: 'Agendadas para os próximos 5 dias',
          para: '/manutencao?urgente=1',
          tom: 'warning' as const,
        }
      : null,
  ].filter((i): i is NonNullable<typeof i> => i !== null)

  const [dataExtenso] = useState(() => {
    const d = new Date().toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    })
    return d.charAt(0).toUpperCase() + d.slice(1)
  })

  return (
    <div className="space-y-6">
      <section className="anim-fade-up relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-primary-dark to-info p-6 text-white shadow-xl shadow-primary/20">
        <span
          className="blob"
          style={{
            width: 240,
            height: 240,
            top: -70,
            right: -50,
            background: 'rgba(255, 255, 255, 0.16)',
            animationDelay: '-4s',
          }}
          aria-hidden
        />
        <span
          className="blob"
          style={{
            width: 170,
            height: 170,
            bottom: -60,
            left: '35%',
            background: 'rgba(255, 255, 255, 0.1)',
            animationDelay: '-9s',
          }}
          aria-hidden
        />
        <div className="shine relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">
              Resumo do inventário de TI
            </p>
            <h1 className="mt-1.5 text-[30px] font-semibold leading-tight tracking-tight sm:text-[34px]">
              Visão geral
            </h1>
            <p className="mt-1.5 text-[13px] text-white/75">{dataExtenso}</p>
          </div>
          <div className="flex flex-col items-start gap-3 md:items-end">
            {edita && (
              <Link
                to="/ativos"
                className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-primary shadow-lg shadow-black/10 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 active:scale-95"
              >
                Gerenciar ativos <ArrowRight size={15} />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Faixa de atenção: o que está urgentemente errado vem antes das
          métricas. Cada item leva à lista já filtrada. */}
      {itensAtencao.length > 0 && (
        <section aria-labelledby="titulo-atencao">
          <div className="mb-2.5 flex items-center gap-2">
            <AlertTriangle size={15} className="text-danger" />
            <h2
              id="titulo-atencao"
              className="text-[11px] font-semibold uppercase tracking-[0.1em] text-content-muted"
            >
              Precisa de atenção
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {itensAtencao.map((i) => (
              <ItemAtencao key={i.rotulo} {...i} />
            ))}
          </div>
        </section>
      )}

      {/* 5 métricas para Admin/Gerente (com solicitações); 4 para os
          demais — a grade de 5 no xl deixa o espaço final vazio sem quebrar. */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="anim-fade-up" style={{ animationDelay: '60ms' }}>
          <Metrica
            icone={<Box size={18} />}
            titulo="Ativos em uso"
            valor={ativosAtivos.length}
            detalhe={`${ativos.length} ativos no total`}
            tom="text-success"
            barra="from-success to-info"
            progresso={ativos.length ? ativosAtivos.length / ativos.length : 0}
          />
        </div>
        <div className="anim-fade-up" style={{ animationDelay: '120ms' }}>
          <Metrica
            icone={<Package size={18} />}
            titulo="Estoque em risco"
            valor={itensRisco.length}
            detalhe={`${itens.length} itens cadastrados`}
            tom="text-warning"
            barra="from-warning to-danger"
            progresso={itens.length ? itensRisco.length / itens.length : 0}
          />
        </div>
        <div className="anim-fade-up" style={{ animationDelay: '180ms' }}>
          <Metrica
            icone={<Wrench size={18} />}
            titulo="Manutenções abertas"
            valor={manutencoesAbertas.length}
            detalhe={
              manutencoesProximas.length > 0
                ? `${manutencoesProximas.length} vencem em até 5 dias`
                : 'Nenhuma urgente'
            }
            tom="text-primary"
            barra="from-primary to-info"
            progresso={manutencoes.length ? manutencoesAbertas.length / manutencoes.length : 0}
          />
        </div>
        {verSolicitacoes && (
          <div className="anim-fade-up" style={{ animationDelay: '240ms' }}>
            <Metrica
              icone={<CalendarClock size={18} />}
              titulo="Solicitações pendentes"
              valor={solicitacoesPendentes.length}
              detalhe={`${solicitacoes.length} solicitações no total`}
              tom="text-info"
              barra="from-info to-primary"
              progresso={
                solicitacoes.length ? solicitacoesPendentes.length / solicitacoes.length : 0
              }
            />
          </div>
        )}
        <div className="anim-fade-up" style={{ animationDelay: '300ms' }}>
          <Metrica
            icone={<LifeBuoy size={18} />}
            titulo="Chamados em aberto"
            valor={chamadosAbertos.length}
            detalhe={
              chamadosCriticos.length > 0
                ? `${chamadosCriticos.length} crítica(s) · ${chamados.length} no total`
                : `${chamados.length} chamados no total`
            }
            tom="text-danger"
            barra="from-danger to-warning"
            progresso={chamados.length ? chamadosAbertos.length / chamados.length : 0}
          />
        </div>
      </section>

      <Reveal atraso={40}>
        <DistribuicaoAtivos ativos={ativos} podeAbrir={verAtivos} />
      </Reveal>

      <Reveal atraso={80}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CabecalhoLista
              icone={<AlertTriangle size={16} className="text-warning" />}
              titulo="Alertas de estoque"
              detalhe={
                itensRisco.length > 0
                  ? `${itensRisco.length} item(ns) no limite ou abaixo`
                  : 'Tudo acima do mínimo'
              }
              cor="bg-warning/15"
              link="/estoque"
              rotuloLink="Ver estoque"
            />
            {itensRisco.length === 0 ? (
              <p className="py-4 text-sm text-content-muted">
                Nenhum item abaixo do mínimo. Tudo certo.
              </p>
            ) : (
              <ul className="space-y-1">
                {itensRisco.map((i, idx) => (
                  <li
                    key={i.codigo}
                    style={{ animationDelay: `${idx * 50}ms` }}
                    className="anim-fade-up -mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 transition-colors duration-200 hover:bg-surface-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm text-content">{i.descricao}</p>
                      <p className="text-xs text-content-muted">
                        {i.codigo} · mín. {i.quantidadeMinima}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-sm font-semibold text-content">
                        {i.quantidade} {i.unidade}
                      </span>
                      <BadgeStatus status={statusEstoque(i)} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CabecalhoLista
              icone={<Wrench size={16} className="text-primary" />}
              titulo="Manutenções agendadas"
              detalhe={
                manutencoesAbertas.length > 0
                  ? `${manutencoesAbertas.length} em aberto`
                  : 'Nenhuma em aberto'
              }
              cor="bg-primary/15"
              link="/manutencao"
              rotuloLink="Ver manutenções"
            />
            {manutencoesAbertas.length === 0 ? (
              <p className="py-4 text-sm text-content-muted">
                Nenhuma manutenção em aberto.
              </p>
            ) : (
              <ul className="space-y-1">
                {manutencoesAbertas.slice(0, 5).map((m, idx) => {
                  const dias = diasAte(m.dataAgendada)
                  const urgente = dias !== null && dias <= 5
                  return (
                    <li
                      key={m.id}
                      style={{ animationDelay: `${idx * 50}ms` }}
                      className="anim-fade-up -mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 transition-colors duration-200 hover:bg-surface-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm text-content">{m.codigoAtivo}</p>
                        <p className="truncate text-xs text-content-muted">{m.descricao}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm text-content">{formatarData(m.dataAgendada)}</p>
                        <p
                          className={cn(
                            'text-xs font-medium',
                            urgente ? 'text-danger' : 'text-content-muted',
                          )}
                        >
                          {dias !== null && dias >= 0 ? `em ${dias} dia(s)` : 'atrasada'}
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>
        </div>
      </Reveal>

      <Reveal atraso={110}>
        <Card>
          <CabecalhoLista
            icone={<LifeBuoy size={16} className="text-danger" />}
            titulo="Fila de chamados"
            detalhe={
              chamadosAbertos.length > 0
                ? `${chamadosAbertos.length} em aberto · mais antigo primeiro`
                : 'Nenhum chamado em aberto'
            }
            cor="bg-danger/15"
            link={verFilaChamados ? '/chamados' : undefined}
            rotuloLink={verFilaChamados ? 'Ver chamados' : undefined}
          />
          {chamados.length === 0 ? (
            <p className="py-4 text-sm text-content-muted">
              Nenhum chamado registrado. A fila vem dos e-mails do GLPI e da tela de Chamados.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {chamadosOrdenados.slice(0, 6).map((c, idx) => (
                <div
                  key={c.id}
                  style={{ animationDelay: `${idx * 50}ms` }}
                  className="anim-fade-up"
                >
                  <CardChamado chamado={c} para={verFilaChamados ? '/chamados' : undefined} />
                </div>
              ))}
            </div>
          )}
          {chamadosOrdenados.length > 6 && verFilaChamados && (
            <p className="mt-3 text-right text-xs text-content-muted">
              + {chamadosOrdenados.length - 6} outro(s) na fila ·{' '}
              <Link to="/chamados" className="font-semibold text-primary hover:underline">
                ver todos
              </Link>
            </p>
          )}
        </Card>
      </Reveal>
    </div>
  )
}
