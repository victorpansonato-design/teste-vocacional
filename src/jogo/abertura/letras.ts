/**
 * Quantas letras de uma fala já foram ditas. Fica fora do estado do React da cena: a legenda anda
 * ~15 vezes por segundo e, se cada letra re-renderizasse a HQ inteira (todas as camadas), a câmera
 * engasgaria no celular. Só o balão (que lê o contador) re-renderiza.
 */
import { useSyncExternalStore } from 'react'

export type Contador = { ler: () => number; mudar: (n: number) => void; inscrever: (f: () => void) => () => void }

export function criarContador(): Contador {
  let n = 0
  const ouvintes = new Set<() => void>()
  return {
    ler: () => n,
    mudar: (v) => { if (v === n) return; n = v; for (const f of ouvintes) f() },
    inscrever: (f) => { ouvintes.add(f); return () => { ouvintes.delete(f) } },
  }
}

export const useContador = (c: Contador) => useSyncExternalStore(c.inscrever, c.ler, c.ler)
