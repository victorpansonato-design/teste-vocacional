import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ponteAltitude } from '@/jogo/ponteAltitude'
import { lerHistorico, salvarAltitude, validarAltitude, type ResultadoAltitude } from './altitude'
import { aberturaVista, lerPartida, lerResultados, salvarJogador, salvarPartida } from './salvo'

const descida: ResultadoAltitude = {
  id: 'altitude-66dcf440-3d31-4827-a2ec-f7faf915f791',
  em: '2026-12-16T12:34:56.000Z',
  respostas: [0, 1, 2, 0, 0, 1, 1, 2],
  coroas: 0,
  melhor: 0,
  manobras: 3,
  metas: 0,
  extras: [],
  ambientes: [],
}

beforeEach(() => {
  const dados = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => dados.set(k, v),
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('formato de uma descida', () => {
  it('aceita os limites, o id alternativo e somente os campos do resultado', () => {
    const r = {
      ...descida,
      id: 'altitude-abc123',
      coroas: 120,
      manobras: 0,
      metas: 3,
      extras: [0, 2, 2, 1],
      ambientes: ['d9-clinica', 'd9-sala-de-aula'],
    }
    expect(validarAltitude({ ...r, email: 'teste@example.com', liberado: true })).toEqual(r)
  })
  it.each([
    { id: 'r123' },
    { id: 'altitude-' },
    { id: 'altitude-a b' },
    { em: 'agora' },
    { em: '2026-02-30T10:15:00Z' },
    { em: '2026-12-16' },
    { respostas: [0] },
    { respostas: Array.from({ length: 8 }) },
    { respostas: [...descida.respostas, 0] },
    { respostas: [0, 1, 2, 0, 0, 1, 1, 3] },
    { extras: [0, 1, 2, 0, 1] },
    { extras: [NaN] },
    { extras: ['1'] },
    { extras: [-1] },
    { coroas: 121 },
    { melhor: -1 },
    { melhor: 1 },
    { manobras: 1.5 },
    { metas: 4 },
    { somenteEscolhas: true },
    { somenteEscolhas: 'sim' },
    { ambientes: ['d9-invalido'] },
    { ambientes: ['d9-empresa', 'd9-empresa'] },
    { ambientes: ['d9-obra', 'd9-estudio', 'd9-clinica'] },
  ])('recusa dados inválidos %j', (invalido) => {
    expect(validarAltitude({ ...descida, ...invalido })).toBeNull()
  })
})

describe('histórico compartilhado', () => {
  it('volta a salvar após JSON truncado sem alterar o histórico só por abri-lo', () => {
    const chave = 'tv-anchieta:resultados-altitude:v1'
    localStorage.setItem(chave, '[{"guia":')
    expect(lerHistorico()).toEqual([])
    expect(localStorage.getItem(chave)).toBe('[{"guia":')
    expect(salvarAltitude(descida, 'nina')).toBe(true)
    expect(lerHistorico()).toEqual([{ jogo: 'altitude', guia: 'nina', resultado: descida }])
  })

  it('reúne por data e atualiza por id sem deslocar a descida nem sobrescrever a HQ', () => {
    const hq = {
      id: 'r123',
      personagem: 'lia',
      guia: 'theo',
      respostas: { oficina: ['prototipo'] },
      em: '2026-12-16T13:00:00Z',
    } as const
    localStorage.setItem('tv-anchieta:resultados', JSON.stringify([hq]))
    salvarPartida({ personagem: 'lia', guia: 'theo', respostas: { oficina: ['prototipo'] } })
    const partida = lerPartida()
    expect(salvarAltitude(descida, 'nina')).toBe(true)
    const nova = { ...descida, id: 'altitude-2', em: '2026-12-16T14:00:00Z' }
    salvarAltitude(nova, 'nina')
    const aprofundada = { ...descida, extras: [2, 0], ambientes: ['d9-social'] }
    salvarAltitude(aprofundada, 'nina')
    expect(lerHistorico()).toEqual([
      { jogo: 'altitude', guia: 'nina', resultado: nova },
      { jogo: 'predio', resultado: hq },
      { jogo: 'altitude', guia: 'nina', resultado: aprofundada },
    ])
    expect(lerResultados()).toEqual([hq])
    expect(lerPartida()).toEqual(partida)
  })
  it('limita as descidas sem pular a abertura do prédio ou habilitar comparação da HQ', () => {
    for (let i = 0; i < 21; i++) salvarAltitude({ ...descida, id: 'altitude-' + i }, 'theo')
    expect(lerHistorico()).toHaveLength(20)
    expect(lerHistorico()[0].resultado.id).toBe('altitude-20')
    expect(aberturaVista()).toBe(false)
    expect(lerResultados()).toEqual([])
  })
  it('ignora entradas corrompidas e não confirma armazenamento indisponível', () => {
    localStorage.setItem(
      'tv-anchieta:resultados-altitude:v1',
      JSON.stringify([{ guia: 'nina', resultado: { ...descida, metas: 8 } }]),
    )
    expect(lerHistorico()).toEqual([])
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('bloqueado')
      },
    })
    expect(salvarAltitude(descida, 'nina')).toBe(false)
    expect(lerHistorico()).toEqual([])
  })
})

function conectar() {
  const enviar = vi.fn()
  const pista = { postMessage: enviar } as unknown as Window
  const sair = vi.fn()
  const cadastro = vi.fn()
  const origem = 'https://teste.example'
  const receber = ponteAltitude(pista, origem, 'theo', sair, cadastro)
  const mensagem = (data: unknown, origin = origem, source: Window | null = pista) =>
    receber({ data, origin, source } as MessageEvent)
  return { enviar, sair, cadastro, mensagem, origem }
}

describe('mensagens da pista', () => {
  it('confere janela e origem para salvar, pedir cadastro e sair', () => {
    const { mensagem, enviar, sair, cadastro, origem } = conectar()
    for (const type of ['altitude:resultado', 'altitude:desbloquear', 'altitude:sair']) {
      const dados = { type, resultado: descida, id: descida.id }
      mensagem(dados, 'https://outra.example')
      mensagem(dados, origem, null)
    }
    expect(enviar).not.toHaveBeenCalled()
    expect(sair).not.toHaveBeenCalled()
    expect(cadastro).not.toHaveBeenCalled()
    expect(lerHistorico()).toEqual([])
    mensagem({ type: 'altitude:sair', muted: true })
    expect(sair).toHaveBeenCalledWith(true)
  })
  it('responde com o id e o sucesso real da gravação, sem esperar o cadastro', () => {
    const { mensagem, enviar, origem } = conectar()
    const id = descida.id
    const type = 'altitude:resultado'
    mensagem({ type, resultado: descida })
    mensagem({ type, resultado: { ...descida, extras: [3] } })
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('sem espaço')
      },
    })
    mensagem({ type, resultado: descida })
    expect(enviar.mock.calls).toEqual(
      [true, false, false].map((salvo) => [{ type: 'altitude:salvo', id, salvo }, origem]),
    )
  })
  it('espera o aceite, permite cancelar e reutiliza a carteirinha sem compartilhar dados', () => {
    const { mensagem, enviar, cadastro, origem } = conectar()
    const id = descida.id
    const pedido = { type: 'altitude:desbloquear', id }
    salvarJogador({
      nomeCompleto: 'Maria Silva',
      nascimento: '2006-06-10',
      cidade: 'Jundiaí',
      escolaridade: 'em_completo',
      telefone: '11987654321',
      email: 'teste@example.com',
    })
    mensagem(pedido)
    expect(enviar).not.toHaveBeenCalled()
    cadastro.mock.calls[0][0](false)
    mensagem(pedido)
    salvarJogador({ consentimento: { aceito: true, em: descida.em } })
    cadastro.mock.calls[1][0](true)
    mensagem(pedido)
    expect(cadastro).toHaveBeenCalledTimes(2)
    expect(enviar.mock.calls).toEqual(
      [false, true, true].map((liberado) => [{ type: 'altitude:desbloqueado', id, liberado }, origem]),
    )
  })
})
