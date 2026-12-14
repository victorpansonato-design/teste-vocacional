/**
 * Orbe de voz no estilo do voice do ChatGPT: disco de céu azul com nuvem branca fluindo.
 *
 * Renderer e técnica de shader adaptados de orb-ui (tema "cloud"), MIT © 2026 Alexander Chen
 * — https://github.com/alexanderqchen/orb-ui. Cores, horizonte, estados e envelopes são nossos,
 * conforme docs/pesquisa/orb-chatgpt-voice.md.
 *
 * Tudo que muda por frame roda num único requestAnimationFrame lendo refs (nada de state React por frame).
 */
import { useLayoutEffect, useRef } from 'react'

export type EstadoOrbe =
  | 'conectando'
  | 'ocioso'
  | 'ouvindo'
  | 'usuario_falando'
  | 'pensando'
  | 'falando'
  | 'mudo'
  | 'encerrado'

type Props = {
  estado: EstadoOrbe
  /** Volume 0..1 da voz do guia (TTS), lido a cada frame. */
  nivelGuia: () => number
  /** Volume 0..1 do microfone, lido a cada frame. */
  nivelMic: () => number
  tamanho: number
  paleta?: PaletaOrbe
  /** Nasce já visível e no tamanho final (continuação de um orbe da tela anterior). */
  semEntrada?: boolean
  /**
   * Chave de continuidade: orbes com a mesma chave compartilham o "relógio" das nuvens.
   * Um orbe novo com `semEntrada` começa exatamente no céu em que o anterior estava.
   */
  continuidade?: string
  /** false = congela no último quadro e não gasta GPU (ex.: tela saindo numa transição). */
  ativo?: boolean
  className?: string
}

/** Paletas do orbe: [topo, céu, base, nuvem]. */
export const PALETAS_ORBE = {
  // medida do print do voice do ChatGPT
  azul: ['#00B6F6', '#01BFFB', '#A3E3FE', '#E2F6FE'],
  // mesmo "céu" em rosa: mesma luminosidade e croma OKLCH do azul, matiz 352°
  rosa: ['#EE7DB2', '#F684B9', '#FFC5DD', '#FFECF4'],
} as const
export type PaletaOrbe = keyof typeof PALETAS_ORBE

/** Relógio das nuvens por chave de continuidade (ver prop `continuidade`). */
const FLUXOS = new Map<string, number>()

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]

const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform float u_act;
uniform float u_dim;
uniform float u_glow;
uniform vec3 u_deep;
uniform vec3 u_sky;
uniform vec3 u_low;
uniform vec3 u_milk;

float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.52;mat2 r=mat2(.8,.6,-.6,.8);
  for(int o=0;o<5;o++){v+=a*noise(p);p=r*p*1.92+vec2(9.7,4.3);a*=.5;}return v;}

void main(){
  vec2 uv=gl_FragCoord.xy/u_res;
  vec2 c=uv-.5;
  float r=length(c);
  float aa=1.5/u_res.x;
  float edge=1.-smoothstep(.5-aa,.5,r);
  if(edge<=0.)discard;

  vec2 p=c*2.;
  float t=u_time;
  vec2 warp=vec2(fbm(p*1.02+vec2(t*.34,-t*.24)),fbm(p*1.08+vec2(-t*.27,t*.32)+vec2(6.7,2.9)));
  vec2 curl=vec2(sin(p.y*2.4+t*.68+warp.y*3.2),cos(p.x*2.1-t*.61+warp.x*3.));
  vec2 w=p+(warp-.5)*(1.18+u_act*.38)+curl*(.035+u_act*.07);
  float broad=fbm(w*.92+vec2(t*.14,-t*.18));
  float folded=fbm(w*1.66+vec2(-t*.23,t*.19)+5.2);
  float field=mix(broad,folded,.3+u_act*.14);

  // horizonte diagonal (mais alto à esquerda), ondulado e vivo
  // a voz "levanta a maré": o horizonte sobe e a faixa de luz engrossa a cada sílaba
  float horizon=.42+.30*(.5-uv.x)+.06*sin((uv.x+warp.x*.2)*4.6+t*.42)+.15*(broad-.5)+.045*u_glow;
  float upper=smoothstep(horizon-.05,horizon+.11,uv.y);
  float band=exp(-pow((uv.y-horizon)*(4.4+u_act*.8-u_glow*1.6),2.));
  float cloud=smoothstep(.24,.79,field);

  vec3 deep=u_deep;
  vec3 sky=u_sky;
  vec3 low=u_low;
  vec3 milk=u_milk;

  vec3 lower=mix(low,mix(low,milk,.6),smoothstep(0.,max(horizon,.01),uv.y));
  vec3 col=mix(lower,sky,upper);
  col=mix(col,deep,upper*smoothstep(.6,1.,uv.y)*(.3+broad*.25));
  col=mix(col,milk,clamp(band*(.5+cloud*.6),0.,.92));
  // fiapos de nuvem no céu, logo acima do horizonte (macios, sem riscos)
  float wisp=upper*smoothstep(.55,.85,broad)*exp(-pow((uv.y-horizon-.1)*3.4,2.))*.3;
  col=mix(col,milk,wisp);
  // luz interna que acende com a sílaba (nuvem clareando por dentro; sem brilho neon na borda)
  // (dosado para os olhos brancos nunca sumirem no claro)
  col=mix(col,milk,u_glow*(.06+band*.24+cloud*upper*.1));
  col*=1.+u_glow*.04;

  float l=dot(col,vec3(.299,.587,.114));
  col=mix(col,vec3(l),u_dim*.5)*(1.-u_dim*.2);
  col+=(noise(gl_FragCoord.xy*.64)-.5)/255.;
  gl_FragColor=vec4(col*edge,edge);
}`

/** Compila e liga o programa do orbe num contexto WebGL. */
function montarPrograma(gl: WebGLRenderingContext) {
  const sh = (tipo: number, src: string) => {
    const s = gl.createShader(tipo)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return s
  }
  const prog = gl.createProgram()!
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'a')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const L = (n: string) => gl.getUniformLocation(prog, n)
  const u = { res: L('u_res'), time: L('u_time'), act: L('u_act'), dim: L('u_dim'), glow: L('u_glow'), deep: L('u_deep'), sky: L('u_sky'), low: L('u_low'), milk: L('u_milk') }
  const cores = new Map<PaletaOrbe, [number, number, number][]>()
  return (px: number, paleta: PaletaOrbe, tempo: number, atividade: number, apagado: number, brilho = 0) => {
    let c = cores.get(paleta)
    if (!c) { c = PALETAS_ORBE[paleta].map(rgb); cores.set(paleta, c) }
    gl.viewport(0, 0, px, px)
    gl.uniform2f(u.res, px, px)
    gl.uniform3f(u.deep, ...c[0])
    gl.uniform3f(u.sky, ...c[1])
    gl.uniform3f(u.low, ...c[2])
    gl.uniform3f(u.milk, ...c[3])
    gl.uniform1f(u.time, tempo)
    gl.uniform1f(u.act, atividade)
    gl.uniform1f(u.dim, apagado)
    gl.uniform1f(u.glow, brilho)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES, 0, 6)
  }
}

const CONTEXTO_GL: WebGLContextAttributes = { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true }

/**
 * Reserva de canvases WebGL com o shader JÁ compilado.
 * Compilar o shader custa dezenas de ms e trava um quadro; por isso isso acontece em momentos ociosos,
 * nunca numa transição. Um orbe novo pega um canvas pronto; ao desmontar, devolve para reaproveitar.
 */
type CanvasPronto = { canvas: HTMLCanvasElement; desenhar: NonNullable<ReturnType<typeof montarPrograma>> }
const reserva: CanvasPronto[] = []
// Máximo de orbes ao mesmo tempo: escolha (2) + conversa (1) durante a transição.
const RESERVA_IDEAL = 3
let semWebgl = false

function criarCanvasPronto(): CanvasPronto | null {
  if (semWebgl) return null
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 8
  const gl = canvas.getContext('webgl', CONTEXTO_GL)
  const desenhar = gl && montarPrograma(gl)
  if (!gl || !desenhar) { semWebgl = true; return null }
  desenhar(8, 'azul', 0, 0, 0) // aquecimento: o driver termina a compilação agora
  gl.finish()
  Object.assign(canvas.style, { display: 'block', width: '100%', height: '100%', borderRadius: '50%' })
  return { canvas, desenhar }
}

let reabastecendo = false
function reabastecer() {
  if (reabastecendo || semWebgl) return
  reabastecendo = true
  const ocioso = (window as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback
  const passo = () => {
    if (reserva.length >= RESERVA_IDEAL) { reabastecendo = false; return }
    const c = criarCanvasPronto()
    if (!c) { reabastecendo = false; return }
    reserva.push(c)
    if (ocioso) ocioso(passo, { timeout: 1500 })
    else setTimeout(passo, 120)
  }
  if (ocioso) ocioso(passo, { timeout: 1500 })
  else setTimeout(passo, 120)
}

// Nunca reabastece sozinha depois de pegar: criar um canvas compila o shader e trava a tela,
// e isso aconteceria bem no meio de uma transição. A reserva é feita só no carregamento.
function pegarCanvas() {
  return reserva.pop() ?? criarCanvasPronto()
}

function devolverCanvas(c: CanvasPronto) {
  c.canvas.remove()
  reserva.push(c)
}

/**
 * Motor WebGL compartilhado: UM contexto e UMA compilação para todos os orbes.
 * Cada orbe recebe o quadro como ImageBitmap transferido (sem cópia) num canvas "bitmaprenderer".
 */
const RESOLUCAO_MOTOR = 512
const motorCompartilhado = (() => {
  let desenhar: ReturnType<typeof montarPrograma> = null
  let tela: OffscreenCanvas | null = null
  let tentou = false
  return {
    disponivel() {
      if (tentou) return !!desenhar
      tentou = true
      if (typeof OffscreenCanvas === 'undefined' || typeof ImageBitmapRenderingContext === 'undefined') return false
      tela = new OffscreenCanvas(RESOLUCAO_MOTOR, RESOLUCAO_MOTOR)
      const gl = tela.getContext('webgl', CONTEXTO_GL) as WebGLRenderingContext | null
      if (!gl) return false
      desenhar = montarPrograma(gl)
      if (desenhar) { desenhar(8, 'azul', 0, 0, 0); gl.finish() }
      return !!desenhar
    },
    quadro(paleta: PaletaOrbe, tempo: number, atividade: number, apagado: number, brilho: number) {
      if (!desenhar || !tela) return null
      desenhar(RESOLUCAO_MOTOR, paleta, tempo, atividade, apagado, brilho)
      return tela.transferToImageBitmap()
    },
  }
})()
const USAR_MOTOR = typeof location !== 'undefined' && location.search.includes('motor')

/** Só para medição (amostrador de desenvolvimento). */
export const __criarCanvasProntoParaTeste = () => criarCanvasPronto()

/** Prepara a reserva de canvases com o shader compilado (chame no início do app). */
export function aquecerOrbes() {
  if (USAR_MOTOR && motorCompartilhado.disponivel()) return
  reabastecer()
}

/** Envelope exponencial independente de frame rate (ataque/release em segundos). */
const seguir = (atual: number, alvo: number, dt: number, ataque: number, release: number) =>
  atual + (alvo - atual) * (1 - Math.exp(-dt / (alvo > atual ? ataque : release)))

// Olhos medidos da referência: largura 12% do diâmetro, altura 31,3%, centros a ±14,7% e 5% acima do meio.
const OLHO_L = 0.12
const OLHO_A = 0.313
const OLHO_DX = 0.147
const OLHO_DY = -0.05

export function Orbe({ estado, nivelGuia, nivelMic, tamanho, paleta = 'azul', semEntrada = false, continuidade, ativo = true, className }: Props) {
  const hospedeiroRef = useRef<HTMLDivElement>(null)
  const corpoRef = useRef<HTMLDivElement>(null)
  const olhosRef = useRef<HTMLDivElement>(null)
  const estadoRef = useRef(estado)
  const ativoRef = useRef(ativo)
  ativoRef.current = ativo
  const continuidadeRef = useRef(continuidade)
  continuidadeRef.current = continuidade
  const niveisRef = useRef({ nivelGuia, nivelMic })
  estadoRef.current = estado
  niveisRef.current = { nivelGuia, nivelMic }

  // useLayoutEffect: o WebGL é criado e o 1º quadro é desenhado antes da pintura — nunca há quadro vazio.
  useLayoutEffect(() => {
    const hospedeiro = hospedeiroRef.current!
    const corpo = corpoRef.current!
    const olhos = olhosRef.current!
    // canvas da reserva: o shader já está compilado, montar este orbe não trava nenhum quadro
    type Pintar = (tempo: number, atividade: number, apagado: number, brilho: number) => void
    let pintarMotor: Pintar | null = null
    let telaMotor: HTMLCanvasElement | null = null
    if (USAR_MOTOR && motorCompartilhado.disponivel()) {
      telaMotor = document.createElement('canvas')
      Object.assign(telaMotor.style, { display: 'block', width: '100%', height: '100%', borderRadius: '50%' })
      const ctxb = telaMotor.getContext('bitmaprenderer')!
      hospedeiro.appendChild(telaMotor)
      pintarMotor = (t, a, d, g) => { const b = motorCompartilhado.quadro(paleta, t, a, d, g); if (b) ctxb.transferFromImageBitmap(b) }
    }
    const pronto = pintarMotor ? null : pegarCanvas()
    const px = Math.max(1, Math.round(tamanho * Math.min(window.devicePixelRatio || 1, 1.5)))
    let pintar: Pintar | null = pintarMotor
    if (pronto) {
      pronto.canvas.width = pronto.canvas.height = px
      hospedeiro.appendChild(pronto.canvas)
      pintar = (t, a, d, g) => pronto.desenhar(px, paleta, t, a, d, g)
    }
    // piscadas: intervalo aleatório de 2,5–6 s; às vezes piscada dupla
    let proximaPiscada = performance.now() + 1800
    let piscadaInicio = -1
    let piscadaDupla = false
    let olharX = 0
    let olharY = 0
    if (!pintar) {
      const [c0, c1, c2, c3] = PALETAS_ORBE[paleta]
      hospedeiro.style.background = `linear-gradient(180deg,${c0} 0%,${c1} 38%,${c3} 62%,${c2} 100%)`
    }
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)')

    let raf = 0
    let antes = performance.now()
    const inicio = antes
    // Relógio compartilhado: dois orbes parados mostram o mesmo céu no mesmo instante,
    // então a troca de um pelo outro entre telas é invisível.
    let fluxo = semEntrada && continuidade && FLUXOS.has(continuidade)
      ? FLUXOS.get(continuidade)!
      : ((performance.now() / 1000) * 0.24) % 800
    let saida = 0 // voz do guia no ritmo das sílabas (rápido)
    let presenca = 0 // "corpo" da voz do guia: alto enquanto a frase dura (lento)
    let entrada = 0 // nível do mic suavizado
    let escala = semEntrada ? 1 : 0.86
    let velEscala = 0 // a escala vira mola durante a fala: cada sílaba "bate" e assenta com elasticidade
    let brilho = 0 // luz interna que acende a cada sílaba
    let opacidade = semEntrada ? 1 : 0
    let velocidade = 1
    let atividade = 0.1
    let apagado = 0
    let falandoDesde = 0

    const quadro = (agora: number) => {
      // O primeiro timestamp de rAF pode anteceder a montagem em um frame pesado.
      const dt = Math.max(0, Math.min((agora - antes) / 1000, 0.05))
      antes = agora
      const e = estadoRef.current
      const calmo = reduzir.matches
      const t = (agora - inicio) / 1000

      const brutoSaida = niveisRef.current.nivelGuia()
      // enquanto o guia fala, o mic não mexe no orbe (nem nos vales entre sílabas)
      const brutoEntrada = e === 'mudo' || brutoSaida > 0.05 || presenca > 0.05 ? 0 : niveisRef.current.nivelMic()
      saida = seguir(saida, calmo ? 0 : brutoSaida, dt, 0.018, e === 'usuario_falando' ? 0.12 : 0.075)
      presenca = seguir(presenca, calmo ? 0 : brutoSaida, dt, 0.18, 0.45)
      entrada = seguir(entrada, calmo ? 0 : brutoEntrada, dt, 0.06, 0.25)
      if (e === 'falando') { if (!falandoDesde) falandoDesde = agora } else falandoDesde = 0
      const aquecido = falandoDesde ? Math.min(1, (agora - falandoDesde) / 150) : 0

      let alvoEscala = 1
      let alvoVel = 1
      let alvoAtiv = 0.1
      let alvoApagado = 0
      let alvoBrilho = 0
      let mola = false
      const sen = (periodo: number) => Math.sin((t * 2 * Math.PI) / periodo)
      switch (e) {
        case 'conectando':
          alvoEscala = 1 + 0.015 * sen(1.6); alvoVel = 1.3; break
        case 'ocioso':
          alvoEscala = 1 + 0.012 * sen(5.6); break
        case 'ouvindo':
        case 'usuario_falando':
          alvoEscala = 1 - 0.035 * entrada + 0.008 * sen(5.6)
          alvoVel = 1.2 + 2 * entrada
          alvoAtiv = 0.28 + 0.5 * entrada
          mola = e === 'usuario_falando'
          break
        case 'pensando':
          alvoEscala = 1 + 0.025 * sen(1.3); alvoVel = 1.5; alvoAtiv = 0.3; alvoApagado = 0.06; break
        case 'falando':
          // duas camadas: a frase "infla" o orbe de leve e cada sílaba dá um pulso visível por cima
          alvoEscala = 1 + 0.03 * presenca + 0.1 * saida
          alvoVel = 1.6 + 3.4 * presenca * aquecido
          alvoAtiv = 0.45 + 0.55 * presenca
          alvoBrilho = 0.25 * presenca + 0.75 * saida
          mola = true
          break
        case 'mudo':
          alvoEscala = 1 + 0.09 * saida; alvoVel = 0.4 + 1.6 * saida; alvoApagado = 1; mola = true; break
        case 'encerrado':
          alvoEscala = 0.9; break
      }

      // escala: na voz é uma mola levemente elástica (6,5 Hz, ζ 0,45): segue cada sílaba e assenta
      // com um pequeno rebote, como algo vivo. Fora da voz, transições suaves de ~280 ms.
      if (calmo) { escala = 1; velEscala = 0 }
      else if (mola) {
        const k = (2 * Math.PI * 6.5) ** 2
        const c = 2 * 0.45 * Math.sqrt(k)
        for (let resta = dt; resta > 0; resta -= 1 / 240) {
          const h = Math.min(resta, 1 / 240)
          velEscala += (k * (alvoEscala - escala) - c * velEscala) * h
          escala += velEscala * h
        }
      } else { escala = seguir(escala, alvoEscala, dt, 0.28, 0.28); velEscala = 0 }
      brilho = seguir(brilho, calmo ? 0 : alvoBrilho, dt, 0.03, 0.12)
      velocidade = seguir(velocidade, alvoVel, dt, 0.28, 0.28)
      atividade = seguir(atividade, alvoAtiv, dt, 0.12, 0.3)
      apagado = seguir(apagado, alvoApagado, dt, 0.3, 0.3)
      opacidade = seguir(opacidade, e === 'encerrado' ? 0 : 1, dt, e === 'encerrado' ? 0.11 : 0.17, 0.11)

      if (!calmo) fluxo += dt * velocidade * 0.24
      if (fluxo > 900) fluxo -= 800
      if (continuidadeRef.current) FLUXOS.set(continuidadeRef.current, fluxo)
      corpo.style.transform = `scale(${escala.toFixed(4)})`
      corpo.style.opacity = opacidade.toFixed(3)

      // ── olhos ──
      if (!calmo && piscadaInicio < 0 && agora >= proximaPiscada) {
        piscadaInicio = agora
        piscadaDupla = Math.random() < 0.18
      }
      let fechar = 0
      if (piscadaInicio >= 0) {
        const duracao = piscadaDupla ? 420 : 170
        const p = (agora - piscadaInicio) / duracao
        if (p >= 1) {
          piscadaInicio = -1
          proximaPiscada = agora + 2500 + Math.random() * 3500
        } else {
          const fase = piscadaDupla ? (p * 2) % 1 : p
          fechar = Math.sin(fase * Math.PI) // 0→1→0
        }
      }
      // pensando: olha pra cima e de lado; falando: acompanha a voz levemente
      const alvoX = e === 'pensando' ? 0.035 : 0
      // falando: os olhos "sobem" a cada sílaba e se abrem um pouco mais na ênfase
      const alvoY = e === 'pensando' ? -0.03 : e === 'falando' ? -(0.01 * presenca + 0.024 * saida) : e === 'usuario_falando' ? 0.008 * entrada : 0
      olharX = seguir(olharX, alvoX, dt, 0.35, 0.35)
      olharY = e === 'falando' ? seguir(olharY, alvoY, dt, 0.035, 0.09) : seguir(olharY, alvoY, dt, 0.08, 0.2)
      const escalaY = (1 - 0.9 * fechar) * (1 + 0.07 * brilho)
      olhos.style.transform = `translate(${(olharX * tamanho).toFixed(2)}px, ${(olharY * tamanho).toFixed(2)}px) scaleY(${escalaY.toFixed(3)})`
      olhos.style.opacity = String(1 - apagado * 0.35)
      if (ativoRef.current) pintar?.(fluxo, atividade, apagado, brilho)
      raf = requestAnimationFrame(quadro)
    }
    quadro(performance.now())

    const visibilidade = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden) { antes = performance.now(); raf = requestAnimationFrame(quadro) }
    }
    document.addEventListener('visibilitychange', visibilidade)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', visibilidade)
      if (pronto) devolverCanvas(pronto) // volta para a reserva (sem recompilar depois)
      telaMotor?.remove()
    }
  }, [tamanho, paleta])

  const olho = (lado: -1 | 1) => ({
    position: 'absolute' as const,
    width: tamanho * OLHO_L,
    height: tamanho * OLHO_A,
    left: tamanho * (0.5 + lado * OLHO_DX - OLHO_L / 2),
    top: tamanho * (0.5 + OLHO_DY - OLHO_A / 2),
    borderRadius: tamanho,
    background: '#fff',
  })

  return (
    <div className={className} style={{ width: tamanho, height: tamanho }} aria-hidden="true">
      <div
        ref={corpoRef}
        style={{ position: 'relative', width: tamanho, height: tamanho, opacity: semEntrada ? 1 : 0, transform: `scale(${semEntrada ? 1 : 0.86})`, willChange: 'transform, opacity' }}
      >
        <div ref={hospedeiroRef} style={{ width: tamanho, height: tamanho, borderRadius: '50%' }} />
        <div
          ref={olhosRef}
          style={{ position: 'absolute', inset: 0, transformOrigin: `50% ${(0.5 + OLHO_DY) * 100}%`, willChange: 'transform' }}
        >
          <span style={olho(-1)} />
          <span style={olho(1)} />
        </div>
      </div>
    </div>
  )
}
