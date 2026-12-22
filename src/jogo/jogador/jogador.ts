/**
 * O jogador: ficha de atributos, inventário e a proteção da Dona Cida, tudo DERIVADO das respostas
 * (nada novo é medido aqui: a ficha mostra o mesmo perfil RIASEC do diagnóstico, só que como jogo).
 *
 * Regra de validade: o atributo de uma opção NUNCA aparece antes da escolha (ninguém "joga para subir
 * Investigação"); o ganho só é mostrado depois.
 */
import { DECISOES, TIPOS, type Decisao, type Tipo } from '../teste/decisoes'
import { NOMES_TIPOS, perfil, type Respostas } from '../teste/diagnostico'

export type Item = { id: string; nome: string; /** ícone 3D recortado; sem ele, a foto da opção vira a carta */ icone?: string; foto: string }

const ARQUIVOS_ITENS: Record<string, string> = {
  prototipo: 'ferro-de-solda', pessoas: 'caderno-entrevistas',
  'd2-medir': 'multimetro', 'd2-grafico': 'fita-registros', 'd2-ligar': 'telefone',
  'd3-bonito': 'pingente-discreto', 'd3-resistente': 'pingente-resistente', 'd3-tremula': 'pingente-facil',
  'd4-parcerias': 'contrato', 'd4-orcamento': 'planilha', 'd4-video': 'camera',
  'd5-lei': 'livro-lei', 'd5-post': 'post', 'd5-permissao': 'cadeado',
  'd6-cuidar': 'kit-primeiros-socorros', 'd6-samu': 'pasta-documentos', 'd6-causa': 'lupa',
  'd7-antenas': 'mapa-antenas', 'd7-app': 'celular-app', 'd7-voluntarios': 'prancheta-voluntarios',
  'd8-aula': 'giz', 'd8-manual': 'manual', 'd8-agentes': 'cracha',
}
/** Ícone 3D do item (se ainda não existir, a carta usa a foto da opção). */
const ICONES: Record<string, string> = Object.fromEntries(Object.entries(ARQUIVOS_ITENS).map(([id, a]) => [id, `/jogo/itens/${a}.webp`]))

const NOMES_ITENS: Record<string, string> = {
  prototipo: 'Ferro de solda',
  pessoas: 'Caderno de entrevistas',
  'd2-medir': 'Multímetro',
  'd2-grafico': 'Fita de registros',
  'd2-ligar': 'Telefone da Dona Cida',
  'd3-bonito': 'Pingente discreto',
  'd3-resistente': 'Pingente resistente',
  'd3-tremula': 'Pingente fácil de apertar',
  'd4-parcerias': 'Contrato de parceria',
  'd4-orcamento': 'Planilha do orçamento',
  'd4-video': 'Câmera',
  'd5-lei': 'Livro da lei',
  'd5-post': 'Post pro bairro',
  'd5-permissao': 'Cadeado',
  'd6-cuidar': 'Kit de primeiros socorros',
  'd6-samu': 'Pasta com documentos',
  'd6-causa': 'Lupa',
  'd7-antenas': 'Mapa das antenas',
  'd7-app': 'Celular com o app',
  'd7-voluntarios': 'Prancheta dos voluntários',
  'd8-aula': 'Giz',
  'd8-manual': 'Manual ilustrado',
  'd8-agentes': 'Crachá de agente',
}

export function itemDa(d: Decisao, opcaoId: string): Item | null {
  const o = d.opcoes.find((x) => x.id === opcaoId)
  if (!o || (d.escolhas ?? 1) > 1) return null // a grade final não dá item: é sobre o futuro
  return { id: o.id, nome: NOMES_ITENS[o.id] ?? o.rotulo, icone: ICONES[o.id], foto: o.foto }
}

export type Ficha = {
  /** 0–1 por tipo (o mesmo perfil do diagnóstico). */
  atributos: Record<Tipo, number>
  /** Tipos em ordem (o primeiro é a "classe" do momento). */
  ordem: Tipo[]
  nivel: number
  itens: Item[]
  /** Salas concluídas sobre 8: a Dona Cida mais protegida a cada uma. */
  protecao: number
}

const SALAS = DECISOES.filter((d) => (d.escolhas ?? 1) === 1)

export function ficha(respostas: Respostas): Ficha {
  const feitas = SALAS.filter((d) => respostas[d.id]?.length)
  const p = perfil(respostas)
  const itens = feitas.map((d) => itemDa(d, respostas[d.id][0])).filter((x): x is Item => !!x)
  return { atributos: p.tipos, ordem: p.ordem, nivel: feitas.length + 1, itens, protecao: feitas.length / SALAS.length }
}

/** No teste rápido não há itens de sala: as imagens escolhidas em cada pergunta viram as cartas. */
export const imagensDa = (respostas: Respostas, decisoes: Decisao[]): Item[] =>
  decisoes.flatMap((d) => (respostas[d.id] ?? []).flatMap((id) => {
    const o = d.opcoes.find((x) => x.id === id)
    return o ? [{ id: o.id, nome: o.rotulo, foto: o.foto }] : []
  }))

/** O que a última escolha somou na ficha: os tipos da opção, do maior para o menor (só para mostrar). */
export function ganhoDa(d: Decisao, opcaoId: string) {
  const o = d.opcoes.find((x) => x.id === opcaoId)
  if (!o) return []
  return TIPOS.filter((t) => (o.tipos[t] ?? 0) > 0)
    .sort((a, b) => (o.tipos[b] ?? 0) - (o.tipos[a] ?? 0))
    .map((t) => ({ tipo: t, nome: NOMES_TIPOS[t].nome, forte: (o.tipos[t] ?? 0) >= 1 }))
}
