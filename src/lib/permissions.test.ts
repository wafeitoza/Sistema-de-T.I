import { describe, expect, it } from 'vitest'
import { ACESSO_ROTA, podeAcessarRota, TODOS_PERFIS } from './permissions'
import { ROTAS_NAVEGACAO } from './rotas'

describe('ACESSO_ROTA', () => {
  it('toda rota do menu tem uma entrada explícita no mapa', () => {
    const semEntrada = ROTAS_NAVEGACAO.map((r) => r.para).filter((para) => !ACESSO_ROTA[para])
    expect(semEntrada).toEqual([])
  })

  it('toda entrada do mapa tem ao menos um perfil', () => {
    for (const [rota, perfis] of Object.entries(ACESSO_ROTA)) {
      expect(perfis.length, `rota ${rota} sem perfis`).toBeGreaterThan(0)
    }
  })
})

describe('podeAcessarRota', () => {
  it('nega rota desconhecida para todos os perfis', () => {
    for (const perfil of TODOS_PERFIS) {
      expect(podeAcessarRota('/rota-que-nao-existe', perfil)).toBe(false)
    }
  })

  it('não deixa o Visualizador operar chamados nem administrar contas', () => {
    expect(podeAcessarRota('/chamados', 'Visualizador')).toBe(false)
    expect(podeAcessarRota('/usuarios', 'Visualizador')).toBe(false)
    expect(podeAcessarRota('/config', 'Visualizador')).toBe(false)
    expect(podeAcessarRota('/solicitacoes', 'Visualizador')).toBe(false)
  })

  it('dá ao Admin acesso a todas as rotas mapeadas', () => {
    for (const rota of Object.keys(ACESSO_ROTA)) {
      expect(podeAcessarRota(rota, 'Admin'), `admin em ${rota}`).toBe(true)
    }
  })
})
