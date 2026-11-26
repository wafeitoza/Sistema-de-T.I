import { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { instalarRecargaAoFoco } from './data/foco'
import { Toasts } from './components/ui/Toasts'
import { AprovacaoPage } from './pages/solicitacoes/AprovacaoPage'
import { AtivosPage } from './pages/ativos/AtivosPage'
import { AuditoriaPage } from './pages/auditoria/AuditoriaPage'
import { ChamadosPage } from './pages/chamados/ChamadosPage'
import { ConfiguracoesPage } from './pages/config/ConfiguracoesPage'
import { DashboardPage } from './pages/DashboardPage'
import { EstoquePage } from './pages/estoque/EstoquePage'
import { EmprestimosPage } from './pages/emprestimos/EmprestimosPage'
import { InventarioPage } from './pages/inventario/InventarioPage'
import { LoginPage } from './pages/LoginPage'
import { ManutencaoPage } from './pages/manutencao/ManutencaoPage'
import { MovimentacoesPage } from './pages/movimentacoes/MovimentacoesPage'
import { FornecedoresPage } from './pages/fornecedores/FornecedoresPage'
import { SetoresPage } from './pages/setores/SetoresPage'
import { SolicitacoesPage } from './pages/solicitacoes/SolicitacoesPage'
import { TermosPage } from './pages/termos/TermosPage'
import { UsuariosPage } from './pages/usuarios/UsuariosPage'

// Relatórios carrega sob demanda: o Recharts é pesado e só é usado nessa rota.
// Sem isso, todo mundo paga o download do gráfico no primeiro acesso.
const RelatoriosPage = lazy(() =>
  import('./pages/relatorios/RelatoriosPage').then((m) => ({ default: m.RelatoriosPage })),
)

function Carregando() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <p className="text-sm text-content-muted">Carregando…</p>
    </div>
  )
}

export default function App() {
  // Item 7 da Fase B: ao voltar para a aba, baixa o que mudou no servidor
  // (no-op no modo local e sem sessão). Desligado no unmount.
  useEffect(() => instalarRecargaAoFoco(), [])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/aprovacao/:token" element={<AprovacaoPage />} />
        <Route element={<Layout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/ativos" element={<AtivosPage />} />
          <Route path="/estoque" element={<EstoquePage />} />
          <Route path="/inventario" element={<InventarioPage />} />
          <Route path="/solicitacoes" element={<SolicitacoesPage />} />
          <Route path="/movimentacoes" element={<MovimentacoesPage />} />
          <Route path="/emprestimos" element={<EmprestimosPage />} />
          <Route path="/setores" element={<SetoresPage />} />
          <Route path="/fornecedores" element={<FornecedoresPage />} />
          <Route path="/termos" element={<TermosPage />} />
          <Route path="/manutencao" element={<ManutencaoPage />} />
          <Route path="/chamados" element={<ChamadosPage />} />
          <Route path="/usuarios" element={<UsuariosPage />} />
          <Route
            path="/relatorios"
            element={
              <Suspense fallback={<Carregando />}>
                <RelatoriosPage />
              </Suspense>
            }
          />
          <Route path="/auditoria" element={<AuditoriaPage />} />
          <Route path="/config" element={<ConfiguracoesPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toasts />
    </BrowserRouter>
  )
}
