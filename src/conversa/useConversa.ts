/**
 * Liga o Motor (que decide o que falar) à interface (o que aparece e toca).
 * Implementa o Canal: falar → legenda letra a letra sincronizada com o áudio; esperar → microfone ou teclado.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { EstadoOrbe } from '@/components/orbe/Orbe'
import { audio } from '@/voz/audio'
import { escutar, vozSuportada, type Escuta } from '@/voz/ouvir'
import { Motor, type Dados, type Entrada, type Espera, type Fala } from './motor'
import type { ChaveFala, GuiaId } from './roteiro'
import { apagarConversa, lerConversa, salvarConversa } from '@/progresso/salvo'

export type Mensagem = {
  id: number
  autor: 'guia' | 'usuario'
  texto: string
  /** Quantas letras já apareceram (legenda digitando). */
  visiveis: number
  /** Cartões especiais no meio da conversa. */
  cartao?: 'resumo' | 'termos'
  dados?: Dados
  /** Quando apareceu (ms desde o início da página): usado pelos testes de tempo de resposta. */
  em?: number
}

type Manifest = Record<string, { arquivo: string; duracao: number; texto?: string; letras?: number[] }>


let proximoId = 1

/** Voz gerada na hora para falas com nome/cidade: desligada (custo zero). Para testar local: ?fala-dinamica */
const FALA_DINAMICA = typeof location !== 'undefined' && new URLSearchParams(location.search).has('fala-dinamica')

/**
 * Baixa em segundo plano os áudios do guia (≈3,7 MB), na ordem do roteiro, 3 de cada vez e com
 * prioridade baixa: quando uma fala for tocada, o arquivo já está no cache e começa sem atraso.
 */
const jaPedidos = new Set<string>()
function preCarregar(guia: GuiaId, man: Manifest) {
  const fila = Object.values(man).map((i) => `/audio/${guia}/${i.arquivo}`).filter((u) => !jaPedidos.has(u))
  fila.forEach((u) => jaPedidos.add(u))
  const proximo = (): Promise<void> | void => {
    const url = fila.shift()
    if (!url) return
    return audio.preCarregar(url).then(proximo)
  }
  for (let i = 0; i < 3; i++) void proximo()
}

/** Fala dinâmica (ex.: "Prazer, Lucas!") gerada no servidor com a mesma voz. null = segue só com legenda. */
const falasGeradas = new Map<string, Promise<{ buffer: AudioBuffer; letras?: number[] } | null>>()
function gerarFala(guia: GuiaId, texto: string) {
  const k = `${guia}:${texto}`
  let p = falasGeradas.get(k)
  if (!p) {
    p = baixarFala(guia, texto)
    falasGeradas.set(k, p)
    void p.then((r) => { if (!r) falasGeradas.delete(k) })
  }
  return p
}

async function baixarFala(guia: GuiaId, texto: string): Promise<{ buffer: AudioBuffer; letras?: number[] } | null> {
  // 2 tentativas: a 1ª chamada da função na Vercel pode "acordar" devagar (cold start + geração na HeyGen)
  for (let tentativa = 1; tentativa <= 2; tentativa++) {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 12000)
    try {
      const r = await fetch(`/api/tts?g=${guia}&t=${encodeURIComponent(texto)}`, { signal: ctrl.signal })
      if (r.ok) {
        const d = (await r.json()) as { audio: string; letras?: number[] }
        const buffer = await audio.carregarBase64(d.audio)
        if (buffer) return { buffer, letras: d.letras }
      } else if (r.status === 400) {
        console.error('[voz] fala dinâmica recusada pelo servidor:', texto)
        return null
      } else console.error('[voz] servidor de voz respondeu', r.status)
    } catch {
      /* rede/timeout: tenta de novo */
    } finally {
      clearTimeout(t)
    }
  }
  return null
}

/** Ritmo da digitação no modo texto (ms por letra), com pausas naturais na pontuação. */
function atrasoLetra(ch: string) {
  if (/[.!?…]/.test(ch)) return 260
  if (/[,;:—]/.test(ch)) return 120
  if (ch === ' ') return 18
  return 24 + Math.random() * 14
}

export function useConversa(guia: GuiaId, modoInicial: 'voz' | 'texto') {
  const [mensagens, setMensagens] = useState<Mensagem[]>([])
  const [espera, setEspera] = useState<Espera | null>(null)
  const [estadoOrbe, setEstadoOrbe] = useState<EstadoOrbe>('conectando')
  const [modo, setModo] = useState<'voz' | 'texto'>(vozSuportada ? modoInicial : 'texto')
  const [mudo, setMudo] = useState(false)
  const [parcial, setParcial] = useState('')
  const [transcrevendo, setTranscrevendo] = useState(false)
  const transcrevendoRef = useRef(false)
  transcrevendoRef.current = transcrevendo
  const [escutando, setEscutando] = useState(false)
  const [precisaToque, setPrecisaToque] = useState(false)
  const [dados, setDados] = useState<Dados>({})
  const [fim, setFim] = useState(false)

  const modoRef = useRef(modo)
  const mudoRef = useRef(mudo)
  modoRef.current = modo
  mudoRef.current = mudo

  const manifest = useRef<Manifest>({})
  const responder = useRef<((e: Entrada) => void) | null>(null)
  const escuta = useRef<Escuta | null>(null)
  const pular = useRef<(() => void) | null>(null)
  const motor = useRef<Motor | null>(null)
  const pendente = useRef<Entrada | null>(null)
  const esperaAtual = useRef<Espera | null>(null)
  const falando = useRef(false)
  const falhasVoz = useRef(0)
  // o servidor não transcreve (ex.: chave não configurada no deploy): o microfone sai de cena na sessão
  const [semTranscricao, setSemTranscricao] = useState(false)
  const vozDisponivel = vozSuportada && !semTranscricao
  const vivo = useRef(true)
  /** Escuta suspensa (pessoa saiu do app, ou está no "Sair da conversa?"): o microfone não abre. */
  const suspensa = useRef(new Set<string>())
  const escutaPausada = useRef(false)

  // modo de medição (?medir): expõe a conversa para os testes automáticos
  useEffect(() => {
    if (import.meta.env.DEV || location.search.includes('medir')) (window as unknown as { __conversa: unknown }).__conversa = { mensagens, estadoOrbe, espera, transcrevendo, escutando, modo }
  }, [mensagens, estadoOrbe, espera, transcrevendo, escutando, modo])

  const atualizarMsg = (id: number, visiveis: number) =>
    setMensagens((ms) => ms.map((m) => (m.id === id && m.visiveis !== visiveis ? { ...m, visiveis } : m)))

  // ───────────── falar ─────────────
  const falar = useCallback(async (fala: Fala) => {
    falando.current = true
    const id = proximoId++
    const total = fala.texto.length

    // De onde vem a voz: 1) roteiro pré-gravado; 2) fala dinâmica (com nome etc.) gerada no servidor.
    // O guia SEMPRE fala com voz, no modo voz e no modo texto (o modo só muda como a pessoa responde).
    let fonte: { origem: string | AudioBuffer; letras?: number[] } | null = null
    const item = manifest.current[`${fala.chave}.${fala.indice}`]
    if (item && fala.texto === item.texto) fonte = { origem: `/audio/${guia}/${item.arquivo}`, letras: item.letras }
    else if (fala.dinamica) {
      // CUSTO ZERO: falas com nome, cidade, e-mail… não são geradas na hora (a API é paga).
      // O guia mostra a frase escrita, no ritmo da leitura, sem voz.
      if (FALA_DINAMICA) {
        setEstadoOrbe('pensando')
        const g = await gerarFala(guia, fala.texto)
        if (g) fonte = { origem: g.buffer, letras: g.letras }
      }
    } else console.error('[voz] fala do roteiro sem áudio gravado:', `${fala.chave}.${fala.indice}`)

    setMensagens((ms) => [...ms, { id, autor: 'guia', texto: fala.texto, visiveis: 0, em: performance.now() }])
    if (fala.chave === 'abertura.antes_do_jogo') salvarConversa({ guia, introVista: true })
    setEstadoOrbe('falando')

    let tocou = false
    if (fonte) {
      const letras = fonte.letras
      pular.current = () => audio.parar()
      const progresso = (p: number, ms: number) => {
        // tempos são do texto falado (pode ter grafia diferente): converte proporcionalmente para a legenda
        const n = letras ? Math.round((letras.filter((t) => t <= ms).length / letras.length) * total) : Math.round(p * total)
        atualizarMsg(id, p >= 1 ? total : n)
      }
      tocou = await audio.tocar(fonte.origem, progresso)
      // arquivo não veio (rede oscilou): tenta mais uma vez antes de desistir da voz
      if (!tocou && typeof fonte.origem === 'string') tocou = await audio.tocar(fonte.origem, progresso)
      atualizarMsg(id, total)
    }
    if (!tocou) {
      if (!fala.dinamica) console.error('[voz] fala sem som:', `${fala.chave}.${fala.indice}`, fala.texto)
      // Último recurso (voz indisponível mesmo após tentar de novo): digita letra por letra, orbe pulsando nas vogais.
      await new Promise<void>((resolve) => {
        let i = 0
        let timer = 0
        const terminar = () => { clearTimeout(timer); audio.simulado = 0; atualizarMsg(id, total); resolve() }
        pular.current = terminar
        const passo = () => {
          if (i >= total) return terminar()
          const ch = fala.texto[i++]
          atualizarMsg(id, i)
          audio.simulado = /[aeiouáéíóúâêôãõ]/i.test(ch) ? 0.75 : /\s/.test(ch) ? 0.05 : 0.4
          timer = window.setTimeout(passo, atrasoLetra(ch))
        }
        passo()
      })
    }
    pular.current = null
    setEstadoOrbe('ocioso')
    await new Promise((r) => setTimeout(r, 220)) // respiro entre frases
    falando.current = false
  }, [guia])

  // ───────────── ouvir ─────────────
  const pararEscuta = useCallback(() => {
    escuta.current?.cancelar()
    escuta.current = null
    setEscutando(false)
    setParcial('')
    setTranscrevendo(false)
  }, [])

  /** Fala algo "por fora" enquanto o motor espera (ex.: "não peguei") e volta a ouvir. */
  const avisar = useCallback(async (chave: ChaveFala, depois?: () => void) => {
    pararEscuta()
    await motor.current?.dizer(chave)
    if (!vivo.current) return
    depois?.()
    if (!responder.current) return
    if (modoRef.current === 'voz' && !mudoRef.current && !esperaAtual.current?.preferirTeclado) ouvirMicrofone()
    else setEstadoOrbe('ocioso')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pararEscuta])

  const irParaTexto = useCallback(() => {
    setModo('texto')
    modoRef.current = 'texto'
    motor.current?.definirModo('texto')
  }, [])

  const ouvirMicrofone = useCallback(() => {
    pararEscuta()
    // fora do app ou num diálogo: não grava; volta a ouvir quando a pessoa voltar
    if (suspensa.current.size) { escutaPausada.current = true; setEstadoOrbe('ocioso'); return }
    setEstadoOrbe('ouvindo')
    setEscutando(true)
    audio.sinal('ouvindo')
    const e = escutar({
      silencioMs: 9000,
      // onde as pessoas pausam no meio da resposta (ditando número, data, nome), espera mais antes de encerrar
      fimSilencioMs: /^(telefone|nascimento|nome|email|cidade)$/.test(esperaAtual.current?.campo ?? '') ? 1700 : 1200,
      campo: esperaAtual.current?.campo,
      aoComecarFala: () => setEstadoOrbe('usuario_falando'),
      aoParcial: (t) => { setParcial(t); setEstadoOrbe('usuario_falando') },
      aoTranscrevendo: () => { setEscutando(false); setTranscrevendo(true); setEstadoOrbe('pensando') },
    })
    escuta.current = e
    void e.promessa.then((r) => {
      if (escuta.current !== e) return
      escuta.current = null
      setEscutando(false)
      setParcial('')
      setTranscrevendo(false)
      if (r.tipo === 'fala') { falhasVoz.current = 0; entregar({ tipo: 'texto', texto: r.texto, via: 'voz' }) }
      else if (r.tipo === 'silencio') entregar({ tipo: 'silencio' })
      else if (r.tipo === 'vazio') void avisar('global.nao_entendi')
      // microfone que nem abre (negado, ocupado por outro app): não adianta insistir — segue por texto
      else if (r.tipo === 'negado' || (r.tipo === 'erro' && /^(microfone|gravador)$/.test(r.erro))) void avisar('global.microfone_negado', irParaTexto)
      else if (r.tipo === 'erro' && r.erro === 'stt-indisponivel') { setSemTranscricao(true); void avisar('global.voz_falhou', irParaTexto) }
      else if (r.tipo === 'erro') {
        falhasVoz.current++
        if (falhasVoz.current >= 2) void avisar('global.voz_falhou', irParaTexto)
        else void avisar('global.nao_entendi')
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pararEscuta, avisar, irParaTexto])

  // ───────────── esperar ─────────────
  const esperar = useCallback((esp: Espera) => {
    // A pessoa respondeu antes da pergunta chegar (digitou enquanto o guia falava): entrega na hora.
    const adiantada = pendente.current
    if (adiantada) {
      pendente.current = null
      setEstadoOrbe('pensando')
      return Promise.resolve(adiantada)
    }
    esperaAtual.current = esp
    setEspera(esp)
    return new Promise<Entrada>((resolve) => {
      responder.current = resolve
      if (modoRef.current === 'voz' && !mudoRef.current && !esp.preferirTeclado) ouvirMicrofone()
      else setEstadoOrbe('ocioso')
    })
  }, [ouvirMicrofone])

  /** Entrega a resposta (de voz, teclado ou opção) ao motor. */
  const ultimaEntrega = useRef({ texto: '', em: 0 })
  const entregar = useCallback((e: Entrada) => {
    // a mesma resposta duas vezes seguidas (toque duplo, Enter + toque): a 2ª viraria resposta da PRÓXIMA pergunta
    if (e.tipo === 'texto') {
      const agora = performance.now()
      if (e.texto === ultimaEntrega.current.texto && agora - ultimaEntrega.current.em < 1500) return
      ultimaEntrega.current = { texto: e.texto, em: agora }
    }
    const r = responder.current
    if (!r) {
      // Guia ainda falando (antes de perguntar): guarda a resposta, mostra o balão e pula a fala atual.
      // Toque em opção fora de hora (2º toque rápido, dois dedos, botão sumindo): ignora — a opção era
      // da pergunta anterior e cortaria a fala seguinte.
      if (e.tipo === 'silencio' || e.tipo === 'opcao' || pendente.current) return
      pendente.current = e
      const texto = e.texto
      setMensagens((ms) => [...ms, { id: proximoId++, autor: 'usuario', texto, visiveis: texto.length, em: performance.now() }])
      pular.current?.()
      return
    }
    // respondeu durante um aviso (ex.: "não peguei"): corta o aviso e entrega
    if (falando.current) pular.current?.()
    responder.current = null
    esperaAtual.current = null
    pararEscuta()
    setEspera(null)
    if (e.tipo !== 'silencio') {
      const texto = e.tipo === 'opcao' ? e.rotulo : e.texto
      setMensagens((ms) => [...ms, { id: proximoId++, autor: 'usuario', texto, visiveis: texto.length, em: performance.now() }])
      setEstadoOrbe('pensando')
    }
    r(e)
  }, [pararEscuta])

  // ───────────── ciclo de vida ─────────────
  useEffect(() => {
    // `ativo` é desta montagem: no modo estrito do React o efeito monta duas vezes, e o motor da
    // primeira montagem precisa morrer de verdade (senão dois motores conversam ao mesmo tempo)
    let ativo = true
    vivo.current = true
    const salvo = lerConversa()
    const meu = salvo?.guia === guia ? salvo : null
    const inicial = meu?.dados ?? {}
    // a conversa volta como estava: as mensagens já ditas aparecem inteiras, sem repetir a fala
    if (meu?.mensagens?.length) setMensagens(meu.mensagens.map((m) => ({ id: proximoId++, autor: m.autor, texto: m.texto, visiveis: m.texto.length, cartao: m.cartao, dados: m.dados })))
    const m = new Motor(guia, {
      falar: (f) => (ativo ? falar(f) : new Promise<void>(() => {})),
      esperar: (e) => (ativo ? esperar(e) : new Promise<Entrada>(() => {})),
      mostrar: (tipo, d) => setMensagens((ms) => [...ms, { id: proximoId++, autor: 'guia', texto: '', visiveis: 0, cartao: tipo, dados: d }]),
      trocarModo: () => { irParaTexto(); pararEscuta() },
      antecipar: (falas) => { if (FALA_DINAMICA) falas.forEach((f) => void gerarFala(f.guia, f.texto)) },
    }, modoRef.current, inicial, (d) => { setDados(d); salvarConversa({ guia, dados: d }) })
    motor.current = m
    setDados(inicial)
    audio.aoPrecisarDeToque = () => setPrecisaToque(true)
    audio.aoRetomar = () => setPrecisaToque(false)

    fetch(`/audio/${guia}/manifest.json`)
      .then((r) => (r.ok && (r.headers.get('content-type') ?? '').includes('json') ? r.json() : {}))
      .catch(() => ({}))
      .then(async (man: Manifest) => {
        manifest.current = man
        preCarregar(guia, man)
        await new Promise((r) => setTimeout(r, 1300)) // orbe pousa da transição e "conecta" antes da 1ª fala
        if (!ativo) return
        audio.sinal('conectar')
        setEstadoOrbe('ocioso')
        // conversa já terminada: só mostra o histórico e o convite para o jogo
        if (meu?.fim) { setFim(true); return }
        await m.rodar(!!meu?.introVista || Object.keys(inicial).length > 0)
        if (ativo) { setFim(true); salvarConversa({ guia, fim: true }) }
      })
    return () => {
      ativo = false
      vivo.current = false
      escuta.current?.cancelar()
      escuta.current = null
      audio.parar()
      audio.fecharMicrofone()
      audio.aoPrecisarDeToque = null
      audio.aoRetomar = null
    }
  }, [guia, falar, esperar, irParaTexto, pararEscuta])

  // ───────────── ações da interface ─────────────
  const enviarTexto = (texto: string) => {
    if (!texto.trim()) return
    entregar({ tipo: 'texto', texto: texto.trim(), via: 'teclado' })
  }

  const escolherOpcao = (valor: string, rotulo: string) => entregar({ tipo: 'opcao', valor, rotulo })

  const alternarMudo = () => {
    const novo = !mudoRef.current
    setMudo(novo)
    mudoRef.current = novo
    if (novo) {
      pararEscuta()
      setEstadoOrbe('mudo')
    } else if (modoRef.current === 'voz' && responder.current && !falando.current) {
      ouvirMicrofone()
    } else setEstadoOrbe(falando.current ? 'falando' : 'ocioso')
  }

  const trocarModo = (novo: 'voz' | 'texto') => {
    if (novo === 'voz' && !vozDisponivel) return
    setModo(novo)
    modoRef.current = novo
    motor.current?.definirModo(novo)
    if (novo === 'texto') { pararEscuta(); setEstadoOrbe(falando.current ? 'falando' : 'ocioso') }
    else {
      audio.destravar()
      falhasVoz.current = 0
      preCarregar(guia, manifest.current)
      if (responder.current && !falando.current) void avisar('global.modo_voz')
    }
  }

  /** Abre o microfone agora (ex.: tocou no microfone enquanto o teclado era o preferido). */
  const falarAgora = () => {
    if (!vozDisponivel || !responder.current || falando.current) return
    audio.destravar()
    if (mudoRef.current) { setMudo(false); mudoRef.current = false }
    if (modoRef.current !== 'voz') trocarModo('voz')
    else ouvirMicrofone()
  }

  /** A pessoa tocou no campo para digitar: para de ouvir (não grava enquanto digita). */
  const digitar = () => {
    if (escuta.current && !transcrevendo) { pararEscuta(); setEstadoOrbe('ocioso') }
  }

  /**
   * Suspende a escuta enquanto `motivo` durar (app em segundo plano, diálogo aberto). Se estava
   * ouvindo, para sem perder a pergunta; quando todos os motivos acabam, volta a ouvir sozinho.
   */
  const suspender = useCallback((motivo: string, sim: boolean) => {
    if (sim) {
      if (suspensa.current.has(motivo)) return
      suspensa.current.add(motivo)
      if (escuta.current && !transcrevendoRef.current) { pararEscuta(); setEstadoOrbe(falando.current ? 'falando' : 'ocioso'); escutaPausada.current = true }
      return
    }
    if (!suspensa.current.delete(motivo) || suspensa.current.size || !escutaPausada.current) return
    escutaPausada.current = false
    if (responder.current && !falando.current && modoRef.current === 'voz' && !mudoRef.current && !esperaAtual.current?.preferirTeclado) ouvirMicrofone()
  }, [pararEscuta, ouvirMicrofone])

  // saiu do app / bloqueou a tela: o microfone fecha (o sistema cortaria de qualquer jeito) e volta na volta
  useEffect(() => {
    const ver = () => suspender('fora', document.hidden)
    document.addEventListener('visibilitychange', ver)
    return () => document.removeEventListener('visibilitychange', ver)
  }, [suspender])

  /** "Pronto": termina a gravação agora, sem esperar o silêncio. */
  const concluirFala = () => escuta.current?.concluir()

  /** Depois que o iPhone "prendeu" o áudio (ligação, Siri…), um toque destrava. */
  const destravarAudio = () => { audio.destravar(); setPrecisaToque(false) }

  const recomecar = () => apagarConversa()

  // cada mensagem nova fica salva (a contagem muda só quando entra mensagem, não a cada letra)
  useEffect(() => {
    if (!mensagens.length) return
    salvarConversa({ guia, mensagens: mensagens.slice(-80).map((m) => ({ autor: m.autor, texto: m.texto, cartao: m.cartao, dados: m.dados })) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mensagens.length, guia])

  return {
    mensagens, espera, estadoOrbe, modo, mudo, parcial, dados, fim, transcrevendo, escutando, precisaToque,
    enviarTexto, escolherOpcao, alternarMudo, trocarModo, falarAgora, recomecar, digitar, concluirFala, destravarAudio, suspender,
    vozSuportada: vozDisponivel,
  }
}
