/**
 * Saudação do guia na tela inicial, com falas JÁ GRAVADAS (sem custo de voz): o "oi" da antiga
 * conversa ("Oi, oi! Prazer, eu sou a Nina." / "E aí! Eu sou o Theo.") e a 1ª frase de
 * `abertura.proposta.1` ("Eu vou te guiar no teste vocacional."), recortada antes da 2ª frase pelo
 * instante das letras, com um fade curto no fim (sem estalo).
 */
import type { GuiaId } from '@/conversa/roteiro'
import { audio } from '@/voz/audio'

type Item = { arquivo: string; texto: string; letras?: number[] }

const OI: Record<GuiaId, string> = { nina: 'abertura.oi.1', theo: 'abertura.oi.0' }
const GUIAR = 'abertura.proposta.1'

export const TEXTO_SAUDACAO: Record<GuiaId, string> = {
  nina: 'Oi, oi! Prazer, eu sou a Nina. Eu vou te guiar no teste vocacional.',
  theo: 'E aí! Eu sou o Theo. Eu vou te guiar no teste vocacional.',
}

const prontos = new Map<GuiaId, Promise<{ oi: AudioBuffer; guiar: AudioBuffer | null } | null>>()

function preparar(g: GuiaId) {
  let p = prontos.get(g)
  if (!p) {
    p = (async () => {
      const m = (await (await fetch(`/audio/${g}/manifest.json`)).json()) as Record<string, Item>
      const oi = m[OI[g]], prop = m[GUIAR]
      if (!oi) return null
      const [bOi, bProp] = await Promise.all([audio.carregar(`/audio/${g}/${oi.arquivo}`), prop ? audio.carregar(`/audio/${g}/${prop.arquivo}`) : null])
      if (!bOi) return null
      return { oi: bOi, guiar: bProp && prop ? recortarPrimeiraFrase(bProp, prop) : null }
    })().catch(() => null)
    prontos.set(g, p)
    void p.then((r) => { if (!r) prontos.delete(g) })
  }
  return p
}

function recortarPrimeiraFrase(buf: AudioBuffer, item: Item): AudioBuffer | null {
  const ctx = audio.contexto
  const i = item.texto.indexOf('. ')
  const proxima = item.letras?.[i + 2]
  if (!ctx || i < 0 || !proxima) return null
  const sr = buf.sampleRate
  const fim = Math.min(buf.length, Math.round(((proxima - 60) / 1000) * sr))
  const saida = ctx.createBuffer(buf.numberOfChannels, fim, sr)
  const fade = Math.round(sr * 0.05)
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c).slice(0, fim)
    for (let j = 0; j < fade; j++) d[fim - 1 - j] *= j / fade
    saida.copyToChannel(d, c)
  }
  return saida
}

/** Diz a saudação; `vivo` corta no meio se o guia mudar ou a tela sair. Devolve se tocou. */
export async function saudar(g: GuiaId, vivo: () => boolean): Promise<boolean> {
  const r = await preparar(g)
  if (!r || !vivo()) return false
  const tocou = await audio.tocar(r.oi)
  if (!tocou || !vivo() || !r.guiar) return tocou
  await new Promise((ok) => setTimeout(ok, 120))
  if (vivo()) await audio.tocar(r.guiar)
  return true
}
