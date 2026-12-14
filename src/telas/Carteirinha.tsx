/**
 * Carteirinha de jogador: cada resposta da conversa preenche um campo (com carimbo), e o cadastro
 * deixa de parecer formulário — vira a criação do jogador. Aparece por um instante a cada campo novo
 * e pode ser aberta tocando no progresso. Telefone e e-mail aparecem mascarados (privacidade).
 */
import { AnimatePresence, motion } from 'motion/react'
import { ROTULO_ESCOLARIDADE } from '@/conversa/entender'
import type { Dados } from '@/conversa/motor'

type Campo = { chave: keyof Dados; rotulo: string; valor: (d: Dados) => string | null }

const mascarar = (s: string, visiveis: number) => (s.length <= visiveis ? s : `${s.slice(0, visiveis)}${'•'.repeat(Math.min(6, s.length - visiveis))}`)

export const CAMPOS_CARTEIRINHA: Campo[] = [
  { chave: 'nomeCompleto', rotulo: 'Nome', valor: (d) => d.nomeCompleto ?? null },
  { chave: 'nascimento', rotulo: 'Idade', valor: (d) => (d.idade ? `${d.idade} anos` : null) },
  { chave: 'escolaridade', rotulo: 'Fase', valor: (d) => (d.escolaridade ? ROTULO_ESCOLARIDADE[d.escolaridade] : null) },
  { chave: 'cidade', rotulo: 'Cidade', valor: (d) => d.cidade ?? null },
  { chave: 'telefone', rotulo: 'WhatsApp', valor: (d) => (d.telefone ? mascarar(d.telefone, 6) : null) },
  { chave: 'email', rotulo: 'E-mail', valor: (d) => (d.email ? mascarar(d.email.split('@')[0], 2) + '@' + (d.email.split('@')[1] ?? '') : null) },
  { chave: 'consentimento', rotulo: 'Termos', valor: (d) => (d.consentimento?.aceito ? 'Aceitos ✓' : null) },
]

export function Carteirinha({ dados, visivel, destaque, aoFechar }: { dados: Dados; visivel: boolean; destaque: keyof Dados | null; aoFechar: () => void }) {
  const preenchidos = CAMPOS_CARTEIRINHA.filter((c) => c.valor(dados)).length
  const iniciais = (dados.nomeCompleto ?? '?').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
  return (
    <AnimatePresence>
      {visivel && (
        <motion.section
          key="carteirinha"
          role="status"
          aria-label={`Carteirinha de jogador: ${preenchidos} de ${CAMPOS_CARTEIRINHA.length} campos`}
          initial={{ y: -40, opacity: 0, rotate: -2 }}
          animate={{ y: 0, opacity: 1, rotate: -1 }}
          exit={{ y: -40, opacity: 0 }}
          transition={{ type: 'spring', bounce: 0.3, duration: 0.55 }}
          onClick={aoFechar}
          className="absolute inset-x-4 top-[calc(env(safe-area-inset-top)+50px)] z-40 mx-auto max-w-[400px] cursor-pointer border-[2.5px] border-[#07162f] bg-[#f4f2ed] p-3 text-[#07162f] shadow-[5px_6px_0_#000a]"
        >
          <header className="mb-2 flex items-center justify-between gap-2 border-b-2 border-[#07162f] pb-1.5">
            <span className="text-[11px] font-[850] uppercase tracking-[0.08em]">Carteirinha de jogador</span>
            <span className="bg-[#07162f] px-1.5 py-0.5 text-[11px] font-[800] text-white tabular-nums">{preenchidos}/{CAMPOS_CARTEIRINHA.length}</span>
          </header>
          <div className="flex gap-3">
            <div className="grid size-[62px] shrink-0 place-items-center border-2 border-[#07162f] bg-[#1249da] text-[22px] font-[850] italic text-white" aria-hidden="true">{iniciais}</div>
            <dl className="grid min-w-0 flex-1 grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-[12.5px] leading-tight">
              {CAMPOS_CARTEIRINHA.map((c) => {
                const v = c.valor(dados)
                const novo = destaque === c.chave
                return (
                  <div key={c.chave} className="contents">
                    <dt className="font-[800] uppercase tracking-[0.04em] text-[#07162f99]">{c.rotulo}</dt>
                    <dd className={`relative min-w-0 truncate font-[700] ${v ? '' : 'text-[#07162f4d]'}`}>
                      {v ?? '—'}
                      {novo && v && (
                        <motion.span
                          aria-hidden="true"
                          initial={{ scale: 2.4, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', bounce: 0.5, duration: 0.45 }}
                          className="ml-1.5 inline-block -rotate-6 border-2 border-[#c0262d] px-1 text-[9.5px] font-[900] uppercase text-[#c0262d]"
                        >
                          ok
                        </motion.span>
                      )}
                    </dd>
                  </div>
                )
              })}
            </dl>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
