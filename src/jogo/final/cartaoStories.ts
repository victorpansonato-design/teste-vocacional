/**
 * O cartão para os Stories (1080 × 1920, a tela inteira de um story) e o compartilhamento.
 *
 * Como o Spotify faz: no app nativo, o Wrapped usa o "Sharing to Stories" da Meta. O app gera a imagem
 * (fundo + adesivo), coloca no pasteboard/intent com o App ID do Facebook e abre `instagram-stories://share`;
 * o Instagram abre o editor do story com a arte pronta. Isso só existe para apps nativos (iOS/Android).
 *
 * Na web, o caminho equivalente é a Web Share API com arquivo: geramos a mesma arte em PNG e chamamos
 * `navigator.share({ files })`. No celular abre a folha de compartilhamento do sistema, onde o Instagram
 * aparece e oferece Story, Feed ou mensagem. Sem suporte, a imagem é baixada para a pessoa postar.
 * Só o arquivo vai no share (com texto junto, alguns apps descartam a imagem).
 */
import type { Area } from '../teste/decisoes'
import { NOMES_TIPOS } from '../teste/diagnostico'
import { AREA_VISUAL, urlOutfit, versao } from './areas'
import type { Resumo } from './resumo'
import type { PersonagemId } from '../EscolhaPersonagem'

export const LARGURA = 1080
export const ALTURA = 1920
const PAPEL = '#f4f2ed'
const MARINHO = '#07162f'
const FONTE = 'Inter, ui-sans-serif, system-ui, sans-serif'

function carregarImagem(src: string) {
  return new Promise<HTMLImageElement | null>((ok) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => ok(img)
    img.onerror = () => ok(null)
    img.src = src
  })
}

/** Quebra o texto em linhas que cabem na largura. */
function linhas(ctx: CanvasRenderingContext2D, texto: string, largura: number) {
  const out: string[] = []
  let atual = ''
  for (const p of texto.split(' ')) {
    const teste = atual ? `${atual} ${p}` : p
    if (ctx.measureText(teste).width > largura && atual) { out.push(atual); atual = p } else atual = teste
  }
  if (atual) out.push(atual)
  return out
}

/** Maior corpo de fonte (até `max`) em que o texto cabe em `maxLinhas`. */
function ajustar(ctx: CanvasRenderingContext2D, texto: string, largura: number, max: number, maxLinhas: number) {
  for (let t = max; t > 40; t -= 4) {
    ctx.font = `italic 800 ${t}px ${FONTE}`
    const l = linhas(ctx, texto, largura)
    if (l.length <= maxLinhas) return { tamanho: t, linhas: l }
  }
  ctx.font = `italic 800 40px ${FONTE}`
  return { tamanho: 40, linhas: linhas(ctx, texto, largura) }
}

/** Painel de HQ: papel, contorno marinho e sombra dura, levemente girado. */
function painel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, giro: number, fundo = PAPEL) {
  ctx.save()
  ctx.translate(x + w / 2, y + h / 2)
  ctx.rotate(giro)
  ctx.fillStyle = '#07162f66'
  ctx.fillRect(-w / 2 + 14, -h / 2 + 16, w, h)
  ctx.fillStyle = fundo
  ctx.fillRect(-w / 2, -h / 2, w, h)
  ctx.lineWidth = 7
  ctx.strokeStyle = MARINHO
  ctx.strokeRect(-w / 2, -h / 2, w, h)
  ctx.restore()
}

export async function desenharCartao(resumo: Resumo, personagem: PersonagemId, area: Area, nome: string, caminho = ''): Promise<Blob | null> {
  const canvas = document.createElement('canvas')
  canvas.width = LARGURA
  canvas.height = ALTURA
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  try { await document.fonts?.load(`italic 800 100px Inter`) } catch { /* segue com a fonte do sistema */ }
  const vis = AREA_VISUAL[area]
  const outfit = await carregarImagem(urlOutfit(personagem, area))

  // fundo: cor da área com anéis concêntricos (o "alvo" do Wrapped) atrás do personagem
  ctx.fillStyle = vis.cor
  ctx.fillRect(0, 0, LARGURA, ALTURA)
  ctx.save()
  ctx.globalAlpha = 0.22
  ctx.strokeStyle = vis.apoio
  for (let r = 90; r < 1500; r += 70) {
    ctx.lineWidth = r % 140 === 20 ? 34 : 14
    ctx.beginPath(); ctx.arc(LARGURA / 2, 1020, r, 0, Math.PI * 2); ctx.stroke()
  }
  ctx.restore()
  // faixa diagonal marinho, como as tarjas da seleção
  ctx.save()
  ctx.translate(LARGURA / 2, 1460)
  ctx.rotate(-0.08)
  ctx.fillStyle = MARINHO
  ctx.fillRect(-900, -70, 1800, 140)
  ctx.restore()

  // topo
  ctx.fillStyle = vis.tinta
  ctx.textBaseline = 'alphabetic'
  ctx.font = `800 34px ${FONTE}`
  ctx.fillText('TESTE VOCACIONAL · UNIANCHIETA', 72, 120)
  ctx.font = `italic 700 48px ${FONTE}`
  ctx.fillText('Meu jeito de resolver é', 72, 214)
  const titulo = resumo.perfil.equilibrado ? 'Muitas portas abertas' : NOMES_TIPOS[resumo.perfil.ordem[0]].nome
  const t = ajustar(ctx, titulo, LARGURA - 144, 150, 2)
  ctx.font = `italic 800 ${t.tamanho}px ${FONTE}`
  t.linhas.forEach((l, i) => ctx.fillText(l, 66, 214 + t.tamanho * (0.98 + i * 0.92)))

  // personagem com a roupa da área, num quadro de HQ
  const topoQuadro = 260 + t.tamanho * (0.98 + (t.linhas.length - 1) * 0.92)
  const quadroH = 1360 - topoQuadro
  painel(ctx, 200, topoQuadro + 40, 680, quadroH - 40, -0.025, vis.apoio)
  if (outfit) {
    // o personagem sai do quadro: a cabeça passa por cima da borda de cima, como numa capa de HQ
    const h = quadroH * 1.16
    const w = (outfit.width / outfit.height) * h
    ctx.save()
    ctx.shadowColor = '#07162f55'
    ctx.shadowOffsetX = 10
    ctx.shadowOffsetY = 12
    ctx.drawImage(outfit, LARGURA / 2 - w / 2, topoQuadro + quadroH - h + 30, w, h)
    ctx.restore()
  }
  // tarja com o nome
  ctx.save()
  ctx.translate(LARGURA / 2, 1460)
  ctx.rotate(-0.08)
  ctx.fillStyle = '#fff'
  ctx.font = `italic 800 58px ${FONTE}`
  ctx.textAlign = 'center'
  ctx.fillText(`${nome}, ${versao(area, personagem)}`, 0, 20)
  ctx.restore()

  // cursos top 3
  painel(ctx, 72, 1550, LARGURA - 144, 260, 0.012)
  ctx.fillStyle = MARINHO
  ctx.font = `800 30px ${FONTE}`
  ctx.fillText('MEUS CURSOS QUE MAIS COMBINAM', 112, 1612)
  resumo.sugestoes.slice(0, 3).forEach((s, i) => {
    const y = 1676 + i * 56
    ctx.fillStyle = vis.cor === '#ffd23f' || vis.cor === '#f29f05' ? MARINHO : vis.cor
    ctx.font = `italic 800 44px ${FONTE}`
    ctx.fillText(String(i + 1), 112, y)
    ctx.fillStyle = MARINHO
    ctx.font = `italic 800 42px ${FONTE}`
    let nomeCurso = s.curso.nome
    while (ctx.measureText(nomeCurso).width > LARGURA - 300 && nomeCurso.length > 4) nomeCurso = nomeCurso.slice(0, -2).trimEnd() + '…'
    ctx.fillText(nomeCurso, 166, y)
  })

  // rodapé
  ctx.fillStyle = vis.tinta
  ctx.font = `700 34px ${FONTE}`
  ctx.textAlign = 'center'
  ctx.fillText(`Qual é o seu? Faça o teste: ${location.host}${caminho}`, LARGURA / 2, 1878)

  return new Promise((ok) => canvas.toBlob((b) => ok(b), 'image/png'))
}

export type Resultado = 'compartilhado' | 'baixado' | 'cancelado' | 'falhou'

/**
 * Chamar direto do toque (sem trabalho assíncrono antes): o iOS só abre a folha de compartilhamento
 * dentro do gesto. Por isso o cartão é gerado antes, quando aparece na tela.
 */
export async function compartilharCartao(blob: Blob): Promise<Resultado> {
  const arquivo = new File([blob], 'meu-resultado-unianchieta.png', { type: 'image/png' })
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo] })
      return 'compartilhado'
    } catch (e) {
      return (e as Error)?.name === 'AbortError' ? 'cancelado' : 'falhou'
    }
  }
  baixarCartao(blob)
  return 'baixado'
}

export function baixarCartao(blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'meu-resultado-unianchieta.png'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
