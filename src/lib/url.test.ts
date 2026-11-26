import { describe, expect, it } from 'vitest'
import { booleanoUrl, valorUrl } from './url'

describe('booleanoUrl', () => {
  it('aceita as formas usuais de escrever verdadeiro', () => {
    expect(booleanoUrl('1')).toBe(true)
    expect(booleanoUrl('true')).toBe(true)
    expect(booleanoUrl('TRUE')).toBe(true)
    expect(booleanoUrl('sim')).toBe(true)
    expect(booleanoUrl('yes')).toBe(true)
  })

  it('trata o resto como falso', () => {
    expect(booleanoUrl('0')).toBe(false)
    expect(booleanoUrl('false')).toBe(false)
    expect(booleanoUrl('')).toBe(false)
    expect(booleanoUrl(null)).toBe(false)
  })
})

describe('valorUrl', () => {
  const status = ['Aberto', 'Em atendimento', 'Aguardando usuário', 'Resolvido']

  it('devolve o valor canônico ignorando caixa', () => {
    expect(valorUrl('aberto', status)).toBe('Aberto')
    expect(valorUrl('EM ATENDIMENTO', status)).toBe('Em atendimento')
  })

  it('ignora acentos', () => {
    expect(valorUrl('aguardando usuario', status)).toBe('Aguardando usuário')
  })

  it('ignora espaços nas pontas', () => {
    expect(valorUrl('  aberto  ', status)).toBe('Aberto')
  })

  it('devolve vazio quando não casa com nenhum valor', () => {
    expect(valorUrl('inventado', status)).toBe('')
    expect(valorUrl('', status)).toBe('')
    expect(valorUrl(null, status)).toBe('')
  })
})
