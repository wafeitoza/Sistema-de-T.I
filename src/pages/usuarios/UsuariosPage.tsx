import { useMemo, useState, type ChangeEvent } from 'react'
import { Camera, KeyRound, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { Avatar } from '../../components/ui/Avatar'
import { AjusteFoto } from '../../components/ui/AjusteFoto'
import { Badge, BadgeStatus } from '../../components/ui/Badge'
import { Botao } from '../../components/ui/Botao'
import { TituloSecao } from '../../components/ui/Card'
import { Entrada, Selecao } from '../../components/ui/Campos'
import { EstadoVazio } from '../../components/ui/EstadoVazio'
import { Modal } from '../../components/ui/Modal'
import { Paginacao } from '../../components/ui/Paginacao'
import { Resumo } from '../../components/ui/Resumo'
import { CabecalhoTabela, Celula, Linha, Tabela } from '../../components/ui/Tabela'
import { apagarConta, criarConta, redefinirConta } from '../../data/admin'
import { modoSupabase } from '../../data/client'
import { gravarColecao, lerColecao } from '../../data/repository'
import { calcularDiff, registrarLog } from '../../lib/audit'
import { redimensionarImagem } from '../../lib/image'
import { TODOS_PERFIS } from '../../lib/permissions'
import { ordenarPor, useOrdenacao, usePaginacao } from '../../lib/tabela'
import { validarEmail } from '../../lib/validation'
import { useAuthStore } from '../../store/auth'
import { useUiStore } from '../../store/ui'
import type { Perfil, Usuario } from '../../types'

const TOM_PERFIL: Record<Perfil, 'primary' | 'info' | 'success' | 'neutral'> = {
  Admin: 'primary',
  Gerente: 'info',
  Técnico: 'success',
  Visualizador: 'neutral',
}

const STATUS_USUARIO = ['Ativo', 'Inativo'] as const

type AlvoModal = 'criar' | Usuario | null

export function UsuariosPage() {
  const usuario = useAuthStore((s) => s.usuario)
  const atualizarSessao = useAuthStore((s) => s.atualizarSessao)
  const notificar = useUiStore((s) => s.notificar)

  const [usuarios, setUsuarios] = useState<Usuario[]>(() =>
    lerColecao<Usuario>('USUARIOS'),
  )
  const [busca, setBusca] = useState('')
  const [alvo, setAlvo] = useState<AlvoModal>(null)
  const [erros, setErros] = useState<Record<string, string>>({})
  const [form, setForm] = useState({
    nome: '',
    email: '',
    setor: '',
    telefone: '',
    perfil: 'Visualizador' as Perfil,
    status: 'Ativo' as 'Ativo' | 'Inativo',
    foto: undefined as string | undefined,
  })
  const [ajustando, setAjustando] = useState(false)
  const [fotoPreview, setFotoPreview] = useState<string | undefined>(undefined)
  const [enviando, setEnviando] = useState(false)
  const [senhaProvisoria, setSenhaProvisoria] = useState<{
    email: string
    senha: string
  } | null>(null)
  const [copiada, setCopiada] = useState(false)
  const [paraExcluir, setParaExcluir] = useState<Usuario | null>(null)

  const { ord, ordenar } = useOrdenacao('nome')

  const editando = alvo !== null && alvo !== 'criar' ? alvo : null
  const criando = alvo === 'criar'
  const proprio = !!editando && !!usuario && editando.email === usuario.email

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    if (!termo) return usuarios
    return usuarios.filter((u) =>
      [u.nome, u.email, u.setor, u.perfil].some((c) =>
        c.toLowerCase().includes(termo),
      ),
    )
  }, [usuarios, busca])

  const pag = usePaginacao(filtrados.length)
  const visiveis = useMemo(
    () => ordenarPor(filtrados, ord).slice(pag.inicio, pag.fim),
    [filtrados, ord, pag.inicio, pag.fim],
  )

  const ativos = usuarios.filter((u) => u.status === 'Ativo').length
  const admins = usuarios.filter((u) => u.perfil === 'Admin').length

  function abrir(u: Usuario) {
    setAlvo(u)
    setErros({})
    setForm({
      nome: u.nome,
      email: u.email,
      setor: u.setor,
      telefone: u.telefone ?? '',
      perfil: u.perfil,
      status: u.status,
      foto: u.foto,
    })
  }

  function abrirCriar() {
    setAlvo('criar')
    setErros({})
    setForm({
      nome: '',
      email: '',
      setor: '',
      telefone: '',
      perfil: 'Visualizador',
      status: 'Ativo',
      foto: undefined,
    })
  }

  function fechar() {
    setAlvo(null)
    setErros({})
  }

  function limparErroFoto() {
    setErros((e) => {
      if (!e.foto) return e
      const { foto: _foto, ...resto } = e
      return resto
    })
  }

  function abrirAjustarFoto() {
    if (!form.foto) return
    setFotoPreview(form.foto)
    setAjustando(true)
  }

  function fecharAjuste() {
    setAjustando(false)
    setFotoPreview(undefined)
  }

  function aoConfirmarAjuste(cortada: string) {
    setForm((f) => ({ ...f, foto: cortada }))
    setAjustando(false)
    setFotoPreview(undefined)
  }

  async function aoEscolherFoto(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0]
    e.target.value = ''
    if (!arquivo) return
    if (!arquivo.type.startsWith('image/')) {
      setErros((erros) => ({ ...erros, foto: 'Selecione um arquivo de imagem' }))
      return
    }
    if (arquivo.size > 5 * 1024 * 1024) {
      setErros((erros) => ({ ...erros, foto: 'A imagem pode ter no máximo 5 MB' }))
      return
    }
    try {
      const preview = await redimensionarImagem(arquivo, 1024, 0.9)
      limparErroFoto()
      setFotoPreview(preview)
      setAjustando(true)
    } catch {
      setErros((erros) => ({ ...erros, foto: 'Não foi possível ler a imagem' }))
    }
  }

  async function salvar() {
    if (alvo === null || enviando) return
    const lista = lerColecao<Usuario>('USUARIOS')
    const novosErros: Record<string, string> = {}

    if (!form.nome.trim()) novosErros.nome = 'Nome é obrigatório'
    if (!form.setor.trim()) novosErros.setor = 'Setor é obrigatório'

    const email = form.email.trim().toLowerCase()
    if (criando) {
      if (!email) novosErros.email = 'E-mail é obrigatório'
      else if (!validarEmail(email)) novosErros.email = 'E-mail inválido'
      else if (lista.some((u) => u.email === email))
        novosErros.email = 'E-mail já cadastrado'
    }

    if (Object.keys(novosErros).length) {
      setErros(novosErros)
      return
    }

    if (alvo === 'criar') {
      const novo: Usuario = {
        email,
        nome: form.nome.trim(),
        perfil: form.perfil,
        setor: form.setor.trim(),
        status: form.status,
        telefone: form.telefone.trim() || undefined,
        foto: form.foto,
      }

      // No modo Supabase a conta (auth) só nasce pela API do servidor.
      if (modoSupabase) {
        setEnviando(true)
        const r = await criarConta({
          nome: novo.nome,
          email,
          perfil: novo.perfil,
          setor: novo.setor,
        })
        setEnviando(false)
        if (!r.ok) {
          setErros({ email: r.erro ?? 'Não foi possível criar o usuário' })
          return
        }
        setSenhaProvisoria({ email, senha: r.senhaProvisoria ?? '' })
      }

      gravarColecao('USUARIOS', [...lista, novo])
      registrarLog({
        usuario: usuario?.email ?? 'desconhecido',
        acao: 'CREATE',
        tabela: 'USUARIOS',
        registroId: novo.email,
        mensagem: `Usuário ${novo.nome} criado`,
      })
      setUsuarios((atuais) => [...atuais, novo])
      notificar('sucesso', `Usuário ${novo.nome} criado com sucesso`)
      fechar()
      return
    }

    const antes = lista.find((u) => u.email === alvo.email)
    if (!antes) return

    const depois: Usuario = {
      ...antes,
      nome: form.nome.trim(),
      setor: form.setor.trim(),
      telefone: form.telefone.trim() || undefined,
      perfil: proprio ? antes.perfil : form.perfil,
      status: proprio ? antes.status : form.status,
      foto: form.foto,
    }

    const mudouFoto = antes.foto !== depois.foto
    const diff = calcularDiff(
      antes as unknown as Record<string, unknown>,
      depois as unknown as Record<string, unknown>,
    ).filter((c) => c.campo !== 'foto')
    gravarColecao(
      'USUARIOS',
      lista.map((u) => (u.email === antes.email ? depois : u)),
    )
    registrarLog({
      usuario: usuario?.email ?? 'desconhecido',
      acao: 'UPDATE',
      tabela: 'USUARIOS',
      registroId: antes.email,
      campos: diff,
      mensagem: `Perfil de ${depois.nome} atualizado${mudouFoto ? ' (foto alterada)' : ''}`,
    })
    if (proprio) atualizarSessao(depois)
    setUsuarios((atuais) =>
      atuais.map((u) => (u.email === antes.email ? depois : u)),
    )
    notificar('sucesso', `Perfil de ${depois.nome} atualizado com sucesso`)
    fechar()
  }

  async function pedirNovaSenha(u: Usuario) {
    if (enviando) return
    setEnviando(true)
    const r = await redefinirConta(u.email)
    setEnviando(false)
    if (!r.ok) {
      notificar('erro', r.erro ?? 'Não foi possível redefinir a senha')
      return
    }
    setCopiada(false)
    setSenhaProvisoria({ email: u.email, senha: r.senhaProvisoria ?? '' })
  }

  async function confirmarExclusao() {
    if (!paraExcluir || enviando) return
    const alvoExcluir = paraExcluir

    // No modo Supabase a conta (auth) só morre pela API do servidor, e a
    // autoexclusão é recusada lá (o botão nem aparece na própria linha).
    if (modoSupabase) {
      setEnviando(true)
      const r = await apagarConta(alvoExcluir.email)
      setEnviando(false)
      if (!r.ok) {
        notificar('erro', r.erro ?? 'Não foi possível excluir o usuário')
        // O modal fica aberto de propósito: um erro como "a conta foi
        // apagada mas o cadastro não" pede para o administrador repetir.
        return
      }
    }

    gravarColecao(
      'USUARIOS',
      lerColecao<Usuario>('USUARIOS').filter((u) => u.email !== alvoExcluir.email),
    )
    registrarLog({
      usuario: usuario?.email ?? 'desconhecido',
      acao: 'DELETE',
      tabela: 'USUARIOS',
      registroId: alvoExcluir.email,
      mensagem: `Usuário ${alvoExcluir.nome} excluído`,
    })
    setUsuarios((atuais) => atuais.filter((u) => u.email !== alvoExcluir.email))
    notificar('sucesso', `Usuário ${alvoExcluir.nome} excluído`)
    setParaExcluir(null)
  }

  return (
    <div className="space-y-5">
      <TituloSecao
        sobre="Sistema"
        descricao="Contas de acesso, perfis de permissão e situação de cada pessoa."
        acao={
          <Botao onClick={abrirCriar}>
            <Plus size={16} /> Novo usuário
          </Botao>
        }
      >
        Usuários
      </TituloSecao>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Resumo titulo="Usuários" valor={usuarios.length} />
        <Resumo titulo="Ativos" valor={ativos} />
        <Resumo
          titulo="Inativos"
          valor={usuarios.length - ativos}
          destaque={usuarios.length - ativos > 0}
        />
        <Resumo titulo="Administradores" valor={admins} />
      </div>

      <div className="relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-content-muted"
        />
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, e-mail, setor ou perfil…"
          className="w-full rounded-lg border border-line bg-surface py-2.5 pl-9 pr-3 text-sm text-content placeholder:text-content-muted transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>

      {filtrados.length ? (
        <Tabela>
          <CabecalhoTabela
            colunas={['Usuário', 'Perfil', 'Setor', 'Telefone', 'Status', '']}
            chaves={['nome', 'perfil', 'setor', 'telefone', 'status', null]}
            ord={ord}
            aoOrdenar={ordenar}
          />
          <tbody>
            {visiveis.map((u) => (
              <Linha key={u.email}>
                <Celula>
                  <div className="flex items-center gap-3">
                    <Avatar
                      nome={u.nome}
                      foto={u.foto}
                      className="h-9 w-9 rounded-lg text-xs shadow-md"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-content">
                        {u.nome}
                        {u.email === usuario?.email && (
                          <span className="ml-1.5 text-xs font-normal text-content-muted">
                            (você)
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-content-muted">
                        {u.email}
                      </p>
                    </div>
                  </div>
                </Celula>
                <Celula>
                  <Badge tom={TOM_PERFIL[u.perfil]}>{u.perfil}</Badge>
                </Celula>
                <Celula className="hidden md:table-cell">{u.setor}</Celula>
                <Celula className="hidden md:table-cell">
                  {u.telefone ?? '—'}
                </Celula>
                <Celula>
                  <BadgeStatus status={u.status} />
                </Celula>
                <Celula className="text-right">
                  <div className="flex justify-end gap-2">
                    {modoSupabase && u.status === 'Ativo' && (
                      <Botao
                        tamanho="sm"
                        variante="secundario"
                        disabled={enviando}
                        onClick={() => pedirNovaSenha(u)}
                        title="Gera uma nova senha provisória para esta conta"
                      >
                        <KeyRound size={14} /> Nova senha
                      </Botao>
                    )}
                    <Botao
                      tamanho="sm"
                      variante="secundario"
                      onClick={() => abrir(u)}
                    >
                      <Pencil size={14} /> Editar
                    </Botao>
                    {/* Some na própria linha: a autoexclusão é recusada também
                        no servidor, mas nem o convite deve aparecer. */}
                    {u.email !== usuario?.email && (
                      <Botao
                        tamanho="sm"
                        variante="secundario"
                        disabled={enviando}
                        onClick={() => setParaExcluir(u)}
                        title="Excluir o cadastro e a conta de acesso"
                      >
                        <Trash2 size={14} /> Excluir
                      </Botao>
                    )}
                  </div>
                </Celula>
              </Linha>
            ))}
          </tbody>
        </Tabela>
      ) : (
        <EstadoVazio
          titulo="Nenhum usuário encontrado"
          mensagem="Ajuste a busca para encontrar o usuário desejado."
          acao={
            <Botao onClick={abrirCriar}>
              <Plus size={16} /> Novo usuário
            </Botao>
          }
        />
      )}

      {filtrados.length > 0 && (
        <Paginacao
          pagina={pag.pagina}
          totalPaginas={pag.totalPaginas}
          totalItens={filtrados.length}
          exibindoDe={pag.inicio + 1}
          exibindoAte={pag.fim}
          aoMudar={pag.setPagina}
        />
      )}

      <Modal
        aberto={senhaProvisoria !== null}
        aoFechar={() => setSenhaProvisoria(null)}
        titulo="Senha provisória gerada"
        rodape={
          <Botao onClick={() => setSenhaProvisoria(null)}>Já anotei</Botao>
        }
      >
        <p className="mb-3 text-sm text-content">
          Envie esta senha para <strong>{senhaProvisoria?.email}</strong>. Ela
          aparece <strong>uma única vez</strong>: na primeira entrada o sistema
          obriga a trocar por uma senha própria.
        </p>
        <div className="flex items-center gap-2 rounded-lg border border-dashed border-primary/50 bg-primary-light/40 px-3 py-2.5">
          <code className="flex-1 break-all font-mono text-sm font-semibold text-content">
            {senhaProvisoria?.senha}
          </code>
          <Botao
            tamanho="sm"
            variante="secundario"
            onClick={() => {
              void navigator.clipboard.writeText(senhaProvisoria?.senha ?? '')
              setCopiada(true)
            }}
          >
            {copiada ? 'Copiada' : 'Copiar'}
          </Botao>
        </div>
      </Modal>

      <Modal
        aberto={alvo !== null}
        aoFechar={() => (ajustando ? fecharAjuste() : fechar())}
        titulo={
          ajustando
            ? 'Ajustar foto de perfil'
            : criando
              ? 'Novo usuário'
              : `Editar perfil — ${editando?.nome ?? ''}`
        }
        rodape={
          ajustando ? (
            <Botao variante="secundario" onClick={fecharAjuste}>
              Voltar
            </Botao>
          ) : (
            <>
              <Botao variante="secundario" onClick={fechar}>
                Cancelar
              </Botao>
              <Botao onClick={salvar} disabled={enviando}>
                {enviando
                  ? 'Aguarde…'
                  : criando
                    ? modoSupabase
                      ? 'Criar usuário e conta'
                      : 'Criar usuário'
                    : 'Salvar'}
              </Botao>
            </>
          )
        }
      >
        {ajustando ? (
          <AjusteFoto
            imagem={fotoPreview ?? ''}
            aoConfirmar={aoConfirmarAjuste}
            aoCancelar={fecharAjuste}
          />
        ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Entrada
            label="Nome *"
            value={form.nome}
            erro={erros.nome}
            onChange={(e) => setForm({ ...form, nome: e.target.value })}
            placeholder="Maria Silva"
            className="sm:col-span-2"
          />
          <Entrada
            label={criando ? 'E-mail *' : 'E-mail'}
            type="email"
            value={form.email}
            erro={erros.email}
            disabled={!criando}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="nome@empresa.com"
            className="sm:col-span-2"
          />
          <div className="flex items-center gap-4 rounded-xl border border-line bg-surface-2 p-3 sm:col-span-2">
            <Avatar
              nome={form.nome || '?'}
              foto={form.foto}
              className="h-16 w-16 rounded-lg text-base"
            />
            <div className="flex min-w-0 flex-col gap-1.5">
              <p className="text-xs font-medium text-content-muted">Foto de perfil</p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-content transition-all hover:border-primary/40 hover:text-primary focus-within:ring-2 focus-within:ring-primary/30">
                  <Camera size={14} />
                  {form.foto ? 'Trocar foto' : 'Escolher foto'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={aoEscolherFoto}
                  />
                </label>
                {form.foto && (
                  <Botao
                    variante="secundario"
                    tamanho="sm"
                    onClick={() => setForm((f) => ({ ...f, foto: undefined }))}
                  >
                    Remover
                  </Botao>
                )}
                {form.foto && (
                  <Botao
                    variante="secundario"
                    tamanho="sm"
                    onClick={abrirAjustarFoto}
                  >
                    Ajustar foto
                  </Botao>
                )}
              </div>
              <p className="text-[11px] text-content-muted">PNG, JPG ou WebP de até 5 MB — otimizada para 256px.</p>
              {erros.foto && (
                <span className="text-xs text-danger">{erros.foto}</span>
              )}
            </div>
          </div>
          <Entrada
            label="Setor *"
            value={form.setor}
            erro={erros.setor}
            onChange={(e) => setForm({ ...form, setor: e.target.value })}
            placeholder="TI"
          />
          <Entrada
            label="Telefone"
            value={form.telefone}
            onChange={(e) => setForm({ ...form, telefone: e.target.value })}
            placeholder="(11) 99999-0000"
          />
          <Selecao
            label="Perfil *"
            value={form.perfil}
            disabled={proprio}
            onChange={(e) =>
              setForm({ ...form, perfil: e.target.value as Perfil })
            }
            opcoes={TODOS_PERFIS.map((p) => ({ valor: p, rotulo: p }))}
          />
          <Selecao
            label="Status *"
            value={form.status}
            disabled={proprio}
            onChange={(e) =>
              setForm({
                ...form,
                status: e.target.value as 'Ativo' | 'Inativo',
              })
            }
            opcoes={STATUS_USUARIO.map((s) => ({ valor: s, rotulo: s }))}
          />
          {proprio && (
            <p className="text-xs text-content-muted sm:col-span-2">
              Você não pode alterar o próprio perfil de acesso nem o status da
              sua conta.
            </p>
          )}
        </div>
        )}
      </Modal>

      <Modal
        aberto={paraExcluir !== null}
        aoFechar={() => setParaExcluir(null)}
        titulo="Excluir usuário"
        rodape={
          <>
            <Botao variante="secundario" onClick={() => setParaExcluir(null)}>
              Cancelar
            </Botao>
            <Botao
              variante="perigo"
              onClick={confirmarExclusao}
              disabled={enviando}
            >
              {enviando ? 'Aguarde…' : 'Excluir'}
            </Botao>
          </>
        }
      >
        <p className="text-sm text-content">
          Confirma a exclusão de <strong>{paraExcluir?.nome}</strong>
          {paraExcluir?.email ? <> — {paraExcluir.email}</> : null}? A ação é
          irreversível.
        </p>
        <p className="mt-3 text-sm text-content">
          {modoSupabase ? (
            <>
              A <strong>conta de acesso</strong> é apagada no Supabase e o
              cadastro sai da lista de usuários — esta pessoa deixa de conseguir
              entrar no sistema. Para só desativar, use o status{' '}
              <strong>Inativo</strong> no cadastro.
            </>
          ) : (
            <>
              O cadastro sai da lista de usuários. Sem Supabase não existe conta
              de acesso para apagar.
            </>
          )}{' '}
          Ativos, manutenções e solicitações em que ela aparece ficam com o nome
          no histórico, e a exclusão fica registrada na auditoria.
        </p>
      </Modal>
    </div>
  )
}
