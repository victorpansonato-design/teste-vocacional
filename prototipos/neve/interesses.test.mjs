import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import catalogo from '../../src/jogo/teste/cursos.gerados.json' with { type: 'json' }
import { areas, decisoes, explorarArea, lerInteresses } from './interesses.ts'

test('exploração opcional por área mantém todas as ofertas e não altera o perfil', () => {
  const respostas = [0,2,0,1,2,1,0,2]
  const antes = lerInteresses(respostas)
  const ids = new Set()
  for (const area of Object.keys(areas)) {
    const lista = explorarArea(area,respostas)
    assert.ok(lista.length)
    for (const [i,item] of lista.entries()) {
      assert.equal(item.curso.area,area)
      if(i) assert.ok(lista[i-1].mencoes >= item.mencoes)
      ids.add(item.curso.id)
    }
  }
  assert.deepEqual(lerInteresses(respostas), antes)
  assert.equal(ids.size, catalogo.length)
  assert.deepEqual(explorarArea('outra', respostas), [])
  assert.deepEqual(explorarArea('saude', []), [])
})

const tipos = [...'RIASEC']
const opcoes = decisoes.flatMap(d => d.opcoes)

test('a Festa das Luzes preserva o convite, as legendas e as fotos na ordem original', () => {
  assert.deepEqual(decisoes[0], {
    titulo: 'FESTA DAS LUZES',
    pergunta: 'A vila vai acender hoje. Que parte você quer fazer?',
    opcoes: [
      { texto: 'Montar as lanternas', foto: 'd2-medir', tipo: 'R' },
      { texto: 'Desenhar as projeções', foto: 'd8-manual', tipo: 'A' },
      { texto: 'Ensinar a turma', foto: 'd9-sala-de-aula', tipo: 'S' },
    ],
  })
})

test('oito convites, 24 atividades e 24 fotos locais distintas', () => {
  assert.equal(decisoes.length, 8)
  assert.equal(new Set(opcoes.map(o => o.texto)).size, 24)
  const fotos = new Set()
  for (const { titulo, pergunta, opcoes } of decisoes) {
    assert.ok(titulo && pergunta.endsWith('?') && pergunta.length <= decisoes[0].pergunta.length)
    assert.equal(opcoes.length, 3)
    assert.equal(new Set(opcoes.map(o => o.tipo)).size, 3)
    for (const { texto, foto, tipo } of opcoes) {
      assert.ok(tipos.includes(tipo) && texto && texto.length <= 21)
      assert.match(foto, /^[a-z0-9-]+$/)
      const arquivo = new URL('../../public/jogo/escolhas/' + foto + '.webp', import.meta.url)
      fotos.add(readFileSync(arquivo, 'base64'))
    }
  }
  assert.equal(fotos.size, 24)
})

test('cada tipo aparece duas vezes por metade, uma ou duas por posição e por par', () => {
  const trios = decisoes.map(d => d.opcoes.map(o => o.tipo))
  for (const [i, tipo] of tipos.entries()) {
    for (const inicio of [0, 4]) {
      assert.equal(trios.slice(inicio, inicio + 4).filter(t => t.includes(tipo)).length, 2)
    }
    const posicoes = [0, 1, 2].map(p => trios.filter(t => t[p] === tipo).length)
    assert.deepEqual(posicoes.sort(), [1, 1, 2])
    for (const outro of tipos.slice(i + 1)) {
      const juntos = trios.filter(t => t.includes(tipo) && t.includes(outro)).length
      assert.ok(juntos === 1 || juntos === 2)
    }
  }
})

test('entradas incompletas, extras ou inválidas não produzem sugestões', () => {
  for (const valor of [-1, 3, 1.5, '1', null, undefined, NaN]) {
    assert.equal(lerInteresses([0, 0, 0, 0, 0, 0, 0, valor]), null)
  }
  for (const lista of [[], Array(8), Array(7).fill(0), Array(9).fill(2)]) {
    assert.equal(lerInteresses(lista), null)
  }
})

test('os 6.561 caminhos preservam escolhas, empates e cobertura do catálogo', () => {
  const distribuicao = [0, 0, 0, 0, 0]
  const vetores = new Map()
  const frequencia = new Map(catalogo.map(c => [c.url, 0]))
  for (let n = 0; n < 3 ** 8; n++) {
    const respostas = [...n.toString(3).padStart(8, '0')].map(Number)
    const marcadas = respostas.map((opcao, i) => decisoes[i].opcoes[opcao])
    const { destaques, outros } = lerInteresses(Object.freeze(respostas))
    const totais = tipos.map(tipo => marcadas.filter(o => o.tipo === tipo).length)
    const destaque = tipos.filter((_, i) => totais[i] === Math.max(...totais))
    assert.deepEqual(destaques.map(g => g.tipo), destaque)
    distribuicao[destaques.length]++
    const grupos = [...destaques, ...outros]
    assert.deepEqual(new Set(grupos.map(g => g.tipo)), new Set(tipos))
    for (const g of grupos) {
      assert.deepEqual(g.escolhas, marcadas.filter(o => o.tipo === g.tipo).map(o => o.texto))
    }
    const urls = destaques.flatMap(g => g.cursos.map(c => c.url))
    assert.ok(urls.length >= 3 && urls.length <= 4)
    assert.equal(new Set(urls).size, urls.length)
    const chave = totais.join('')
    if (vetores.has(chave)) assert.deepEqual(urls, vetores.get(chave))
    vetores.set(chave, urls)
    for (const g of destaques) {
      assert.ok(g.cursos.length)
      for (const c of g.cursos) {
        assert.equal(c.codigo[0], g.tipo)
        assert.ok(frequencia.has(c.url))
        assert.match(c.url, /^https:\/\/anchieta\.br\/graduacao\/[a-z0-9-]+\/$/)
        assert.ok(g.cursos.filter(x => x.codigo === c.codigo && x.area === c.area).length <= 2)
        frequencia.set(c.url, frequencia.get(c.url) + 1)
      }
    }
  }
  assert.equal(vetores.size, 804)
  assert.deepEqual(distribuicao, [0, 3546, 1269, 1566, 180])
  for (const [url, vezes] of frequencia) assert.ok(vezes > 0 && vezes < 0.4 * 3 ** 8, url)
})
