/**
 * Catálogo de efeitos sonoros (samples). Os arquivos ficam em /public/sfx.
 * Créditos e licenças de cada arquivo: public/sfx/creditos.json.
 * Enquanto um som não tem arquivo escolhido, o app usa a versão sintetizada (fallback).
 */
export type NomeSom =
  // vinheta
  | 'portao' | 'tick' | 'riser' | 'slam' | 'slam2' | 'whoosh' | 'florescer'
  // interface
  | 'tap' | 'toggle' | 'swipe' | 'enviar' | 'receber' | 'digitar' | 'conectar' | 'desconectar' | 'ouvir' | 'mudo' | 'sucesso' | 'erro'

type Som = { arquivos: string[]; volume: number; variacao?: number }

export const SONS: Record<NomeSom, Som> = {
  portao: { arquivos: [], volume: 0.8 },
  tick: { arquivos: [], volume: 0.7, variacao: 0.03 },
  riser: { arquivos: [], volume: 0.6 },
  slam: { arquivos: [], volume: 1 },
  slam2: { arquivos: [], volume: 0.9 },
  whoosh: { arquivos: [], volume: 0.75 },
  florescer: { arquivos: [], volume: 0.7 },

  tap: { arquivos: [], volume: 0.5, variacao: 0.03 },
  toggle: { arquivos: [], volume: 0.5 },
  swipe: { arquivos: [], volume: 0.5 },
  enviar: { arquivos: [], volume: 0.5 },
  receber: { arquivos: [], volume: 0.45 },
  digitar: { arquivos: [], volume: 0.25, variacao: 0.03 },
  conectar: { arquivos: [], volume: 0.6 },
  desconectar: { arquivos: [], volume: 0.6 },
  ouvir: { arquivos: [], volume: 0.4 },
  mudo: { arquivos: [], volume: 0.45 },
  sucesso: { arquivos: [], volume: 0.5 },
  erro: { arquivos: [], volume: 0.45 },
}
