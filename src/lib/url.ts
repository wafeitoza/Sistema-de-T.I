/**
 * Leitura dos parâmetros de URL que a aplicação usa como deep-link.
 *
 * O dashboard abre páginas já filtradas (`/chamados?status=Aberto`,
 * `/estoque?risco=1`, `/manutencao?urgente=1`). Quem copia a URL para o
 * endereço do navegador ou para o WhatsApp costuma trocar a caixa, tirar o
 * acento ou escrever `true` no lugar de `1`. Sem normalizar, o filtro falha
 * em silêncio: a página abre mostrando tudo e nenhum chip fica ativo, sem
 * nenhuma pista do que aconteceu.
 */

/** Tira caixa, acentos e espaços das pontas, para comparar textos. */
function chave(texto: string): string {
  return texto
    .trim()
    .toLocaleLowerCase('pt-BR')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
}

/**
 * Lê um parâmetro de URL como booleano. Aceita `1`, `true`, `sim` e `yes`;
 * qualquer outro valor (inclusive `null`) é `false`.
 */
export function booleanoUrl(bruto: string | null): boolean {
  if (!bruto) return false
  return ['1', 'true', 'sim', 'yes'].includes(chave(bruto))
}

/**
 * Casa o parâmetro com um dos valores canônicos, ignorando caixa e acentos.
 * Devolve string vazia quando nada casa — o filtro vira "todos" em vez de
 * esvaziar a lista por um valor que o usuário nem sabe que está errado.
 */
export function valorUrl(bruto: string | null, valores: readonly string[]): string {
  if (!bruto) return ''
  const alvo = chave(bruto)
  return valores.find((v) => chave(v) === alvo) ?? ''
}
