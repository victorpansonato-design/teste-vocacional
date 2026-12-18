import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import catalogo from '../../src/jogo/teste/cursos.gerados.json' with { type: 'json' }
import { aprofundar, areas, decisoes, explorarArea, lerInteresses } from './interesses.ts'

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
const caminhos = Array.from({ length: 3 ** 8 }, (_, n) =>
  Object.freeze([...n.toString(3).padStart(8, '0')].map(Number)))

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
  assert.deepEqual(trios.map(t => t.join('')), ['RAS', 'ISC', 'ACE', 'EIR', 'SRC', 'CEI', 'IAR', 'SEA'])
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
  const exemplosPorCodigo = new Map()
  for (const respostas of caminhos) {
    const marcadas = respostas.map((opcao, i) => decisoes[i].opcoes[opcao])
    const { destaques, outros } = lerInteresses(respostas)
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
      const pontos = letra => totais[tipos.indexOf(letra)]
      const apoio = c => 2 * pontos(c.codigo[1]) + pontos(c.codigo[2])
      const candidatos = catalogo.filter(c => c.codigo[0] === g.tipo)
      assert.equal(apoio(g.cursos[0]), Math.max(...candidatos.map(apoio)))
      const vistos = new Set()
      for (const c of g.cursos) {
        assert.equal(c.codigo[0], g.tipo)
        assert.ok(frequencia.has(c.url))
        assert.match(c.url, /^https:\/\/anchieta\.br\/graduacao\/[a-z0-9-]+\/$/)
        assert.ok(g.cursos.filter(x => x.codigo === c.codigo && x.area === c.area).length <= 2)
        // Alterar um quarto interesse não pode trocar o representante deste código.
        if (!vistos.has(c.codigo)) {
          const chaveLocal = c.codigo + [...c.codigo].map(pontos).join('')
          if (exemplosPorCodigo.has(chaveLocal)) assert.equal(c.id, exemplosPorCodigo.get(chaveLocal))
          exemplosPorCodigo.set(chaveLocal, c.id)
          vistos.add(c.codigo)
        }
        frequencia.set(c.url, frequencia.get(c.url) + 1)
      }
    }
  }
  assert.equal(vetores.size, 804)
  assert.deepEqual(distribuicao, [0, 3546, 1269, 1566, 180])
  for (const [url, vezes] of frequencia) assert.ok(vezes > 0 && vezes < 0.4 * 3 ** 8, url)
  assert.equal(Math.min(...frequencia.values()), 13)
  assert.equal(Math.max(...frequencia.values()), 839)
})

test('sensibilidade às 104.976 trocas individuais, separando mudanças de liderança', () => {
  let margemUm = 0
  const perfis = caminhos.map(respostas => {
    const { destaques, outros } = lerInteresses(respostas)
    if (destaques.length === 1 && destaques[0].escolhas.length - outros[0].escolhas.length === 1) margemUm++
    return {
      lideres: destaques.map(g => g.tipo).join(''),
      ids: destaques.flatMap(g => g.cursos.map(c => c.id)),
    }
  })
  let trocas = 0, mudaramLideres = 0, mesmosCursos = 0, nenhumEmComum = 0
  for (const [i, antes] of perfis.entries()) {
    for (const [j, resposta] of caminhos[i].entries()) {
      for (const alternativa of [0, 1, 2]) {
        if (alternativa === resposta) continue
        trocas++
        const depois = perfis[i + (alternativa - resposta) * 3 ** (7 - j)]
        if (antes.lideres !== depois.lideres) {
          mudaramLideres++
          continue
        }
        const comuns = antes.ids.filter(id => depois.ids.includes(id)).length
        if (comuns === antes.ids.length) mesmosCursos++
        if (!comuns) nenhumEmComum++
      }
    }
  }
  assert.equal(margemUm, 2904)
  assert.equal(trocas, 104976)
  assert.equal(mudaramLideres, 68508)
  assert.equal(mesmosCursos, 6736)
  assert.equal(nenhumEmComum, 2798)
})

test('aprofundamento rejeita histórias incompletas ou impossíveis, inclusive em rodadas posteriores', () => {
  for (const invalido of [null, undefined, {}, '00000000', 0, [1], Array(8), Array(8).fill(3)]) {
    assert.equal(aprofundar(invalido, []), null)
  }
  for (const extras of [null, undefined, {}, '0', 0, Array(1), [0, undefined, 1], [0, 0, 0, 0, 0]]) {
    assert.equal(aprofundar(caminhos[0], extras), null)
  }
  for (const valor of [-1, 3, 1.5, '1', null, undefined, NaN, Infinity]) {
    assert.equal(aprofundar(caminhos[0], [valor]), null)
    assert.equal(aprofundar(caminhos[0], [0, valor]), null)
  }
})

test('todos os aprofundamentos equilibram exposição e preservam cada evidência sem repontuar', () => {
  const blocos = { 2: 0, 3: 0, 4: 0 }
  let recomendados = 0, completos = 0
  for (const respostas of caminhos) {
    const antes = lerInteresses(respostas)
    const grupos = [...antes.destaques, ...antes.outros]
    const [primeiro, segundo] = grupos.map(g => g.escolhas.length)
    const recomendado = primeiro - segundo <= 1
    if (recomendado) recomendados++
    const hipoteses = grupos.filter(g => segundo === 1 || g.escolhas.length >= segundo)
    const posicoes = new Map(hipoteses.map(g => [g.tipo, []]))
    const rodadas = []
    const textos = new Set(opcoes.map(o => o.texto))
    const pares = new Set()
    for (let i = 0; ; i++) {
      const extras = Array(i).fill(0)
      const { proxima } = aprofundar(respostas, extras)
      if (!proxima) {
        assert.equal(aprofundar(respostas, [...extras, 0]), null)
        break
      }
      assert.ok(i < 4 && proxima.pergunta.endsWith('?'))
      assert.equal(proxima.opcoes.length, Math.min(3, hipoteses.length))
      assert.equal(aprofundar(respostas, [...extras, proxima.opcoes.length]), null)
      const letras = proxima.opcoes.map(o => o.tipo)
      assert.equal(new Set(letras).size, letras.length)
      for (const [pos, { tipo, texto }] of proxima.opcoes.entries()) {
        assert.ok(posicoes.has(tipo) && texto && !textos.has(texto))
        textos.add(texto)
        posicoes.get(tipo).push(pos)
        for (const outra of letras.slice(pos + 1)) pares.add([tipo, outra].sort().join(''))
      }
      rodadas.push(proxima)
    }
    assert.equal(rodadas.length, Math.min(4, hipoteses.length))
    assert.equal(new Set(rodadas.map(r => r.pergunta)).size, rodadas.length)
    assert.equal(pares.size, hipoteses.length === 6 ? 12 : hipoteses.length * (hipoteses.length - 1) / 2)
    blocos[rodadas.length]++
    for (const ocorrencias of posicoes.values()) {
      assert.equal(ocorrencias.length, rodadas.length * rodadas[0].opcoes.length / hipoteses.length)
      assert.equal(new Set(ocorrencias).size, ocorrencias.length)
    }

    // Percorrer cada prefixo, inclusive se a pessoa decidir parar antes do fim.
    function conferir(extras, evidencias) {
      const estado = aprofundar(respostas, Object.freeze(extras))
      const proxima = rodadas[extras.length] ?? null
      assert.equal(estado.recomendado, recomendado)
      assert.deepEqual(estado.evidencias, evidencias)
      assert.deepEqual(estado.proxima, proxima)
      if (!proxima) {
        completos++
        return
      }
      for (const [indice, opcao] of proxima.opcoes.entries()) {
        conferir([...extras, indice], [...evidencias, opcao])
      }
    }
    conferir([], [])
    assert.deepEqual(lerInteresses(respostas), antes)
  }
  assert.deepEqual(blocos, { 2: 3303, 3: 2772, 4: 486 })
  assert.equal(recomendados, 5919)
  assert.equal(completos, 127422)
})
