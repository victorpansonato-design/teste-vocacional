/**
 * Texto FALADO × texto ESCRITO.
 * A legenda mostra a grafia correta ("Anchieta", "WhatsApp"); a voz recebe a grafia que a faz
 * pronunciar como um brasileiro fala. Só a geração de áudio usa isto.
 *
 * Por que não só o dicionário de pronúncia (IPA)? Com as vozes "instant" da HeyGen ele não surtiu
 * efeito em todos os casos (ex.: "Anchieta" continuou saindo "Antchiéta"). A grafia fonética resolve.
 */
export const GRAFIA_FALADA: [RegExp, string][] = [
  // todas aprovadas de ouvido pelo cliente
  [/\bAnchieta\b/g, 'Anxieta'], // An-xi-É-ta (o "ch" saía "tch", como em espanhol)
  [/\bWhatsApp\b/g, 'zap'], // "WhatsApp" saía "whotip"
  [/\bDDD\b/g, 'dê dê dê'], // sigla soletrada
  [/\bE aí(?!\p{L})/gu, 'Eaí'], // dito numa palavra só (separado saía torto); \b não funciona após "í"
]

/** E-mail lido como a gente fala: "ana.souza@gmail.com" → "ana ponto souza arroba gmail ponto com". */
function emailFalado(email: string) {
  return email
    .replace(/@/g, ' arroba ')
    .replace(/\./g, ' ponto ')
    .replace(/_/g, ' underline ')
    .replace(/-/g, ' traço ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function paraFala(texto: string) {
  const comEmail = texto.replace(/[\w.%+-]+@[\w-]+(\.[\w-]+)+/g, emailFalado)
  return GRAFIA_FALADA.reduce((t, [re, troca]) => t.replace(re, troca), comEmail)
}
