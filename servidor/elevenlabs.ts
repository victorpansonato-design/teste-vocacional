/**
 * Transcrição com ElevenLabs Scribe (a mais precisa em português em dez/2026 — ver docs/pesquisa/microfone.md).
 * Chamada direta (sem passar pela HeyGen): mais rápida e aceita "termos-chave" por pergunta, que ensinam o
 * modelo a esperar, por exemplo, nomes de cidades da região na pergunta da cidade.
 *
 * Só é usada se ELEVENLABS_API_KEY estiver configurada; senão o servidor segue com a HeyGen (scribe-v2).
 */
import { limparTranscricao } from './heygen.ts'

const URL_STT = 'https://api.elevenlabs.io/v1/speech-to-text'
// do mais novo para o mais antigo: se a conta ainda não tiver o modelo novo, cai para o anterior
const MODELOS = ['scribe_v3', 'scribe_v2']

/** Palavras que a pessoa provavelmente vai dizer em cada pergunta (melhora muito nomes próprios e termos raros). */
export const TERMOS_POR_CAMPO: Record<string, string[]> = {
  cidade: [
    'Jundiaí', 'Várzea Paulista', 'Campo Limpo Paulista', 'Itupeva', 'Louveira', 'Cabreúva', 'Jarinu', 'Itatiba', 'Vinhedo',
    'Valinhos', 'Campinas', 'Cajamar', 'Franco da Rocha', 'Francisco Morato', 'Caieiras', 'Atibaia', 'Indaiatuba', 'Salto',
    'Bragança Paulista', 'Morungaba', 'Pirapora do Bom Jesus', 'Santana de Parnaíba', 'Mairiporã', 'Sorocaba', 'São Paulo',
  ],
  escolaridade: ['ensino médio', 'ensino fundamental', 'faculdade', 'técnico', 'Etec', 'Senai', 'Senac', 'EJA', 'supletivo', 'cursinho', 'pós-graduação'],
  email: ['arroba', 'ponto com', 'gmail', 'hotmail', 'outlook', 'yahoo', 'icloud', 'underline'],
  telefone: ['DDD', 'zap', 'WhatsApp'],
  nascimento: ['dois mil e', 'mil novecentos e'],
  consentimento: ['autorizo', 'termos', 'pode sim'],
  resumo: ['tudo certo', 'corrigir', 'nome', 'data de nascimento', 'cidade', 'e-mail', 'WhatsApp'],
  comecar: ['bora', 'partiu'],
}

export async function transcreverElevenLabs(chave: string, wav: Uint8Array, campo?: string): Promise<string> {
  const termos = (campo && TERMOS_POR_CAMPO[campo]) || []
  let ultimoErro = ''
  for (const modelo of MODELOS) {
    for (const comTermos of termos.length ? [true, false] : [false]) {
      const form = new FormData()
      form.append('model_id', modelo)
      form.append('language_code', 'por')
      form.append('tag_audio_events', 'false')
      form.append('diarize', 'false')
      if (comTermos) for (const t of termos) form.append('keyterms', t)
      form.append('file', new Blob([new Uint8Array(wav)], { type: 'audio/wav' }), 'fala.wav')
      const r = await fetch(URL_STT, { method: 'POST', headers: { 'xi-api-key': chave }, body: form })
      if (r.ok) return limparTranscricao(((await r.json()) as { text?: string }).text ?? '')
      ultimoErro = `elevenlabs ${modelo} ${r.status} ${(await r.text()).slice(0, 160)}`
      // 401/402/429/5xx: não adianta trocar de modelo — devolve para quem chamou tentar a HeyGen
      if (r.status === 401 || r.status === 402 || r.status === 429 || r.status >= 500) throw new Error(ultimoErro)
      // 400/404/422: modelo ou "keyterms" não aceitos nesta conta → tenta sem termos / modelo anterior
    }
  }
  throw new Error(ultimoErro)
}
