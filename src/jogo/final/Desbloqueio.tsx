/**
 * Desbloquear o resultado: no fim do jogo, a carteirinha de jogador pede o que falta (nascimento,
 * estudos, cidade, WhatsApp e e-mail) e o aceite, num formulário só — sem conversa. O nome já veio do
 * início. Cada campo usa os mesmos validadores da antiga conversa (data por extenso, telefone com DDD,
 * e-mail com sugestão para domínio digitado errado). Uma vez completo, o aparelho não pede de novo.
 */
import { useMemo, useState, type FormEvent } from 'react'
import { Check, Lock, LockOpen } from 'lucide-react'
import { extrairCidade, extrairData, extrairEmail, extrairNome, extrairTelefone, mascararTelefone, OPCOES_ESCOLARIDADE, type Escolaridade } from '@/conversa/entender'
import type { Dados } from '@/conversa/motor'
import { lerJogador, salvarJogador } from '@/progresso/salvo'
import './desbloqueio.css'

type Campo = 'nome' | 'nascimento' | 'escolaridade' | 'cidade' | 'telefone' | 'email' | 'aceite'

const mascararData = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 8)
  return d.length <= 2 ? d : d.length <= 4 ? `${d.slice(0, 2)}/${d.slice(2)}` : `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`
}
const dataDoIso = (iso?: string) => (iso ? iso.split('-').reverse().join('/') : '')

export function Desbloqueio({ aoDesbloquear, aoEnviar, autorizacao, chamada = 'Completa sua carteirinha de jogador pra desbloquear.' }: { aoDesbloquear: (d: Dados) => void; /** Os dados foram aceitos (o cadeado começa a abrir). */ aoEnviar?: () => void; /** Autorização de uso de imagem, dada no mesmo aceite (eventos). */ autorizacao?: string; chamada?: string }) {
  const salvo = useMemo(lerJogador, [])
  const [v, setV] = useState({
    nome: salvo.nomeCompleto ?? '',
    nascimento: dataDoIso(salvo.nascimento),
    escolaridade: (salvo.escolaridade ?? '') as Escolaridade | '',
    cidade: salvo.cidade ?? '',
    telefone: salvo.telefone ? mascararTelefone(salvo.telefone) : '',
    email: salvo.email ?? '',
    aceite: false,
  })
  const [tocados, setTocados] = useState<Set<Campo>>(new Set())
  const [abrindo, setAbrindo] = useState(false)

  const nome = extrairNome(v.nome)
  const data = v.nascimento.length === 10 ? extrairData(v.nascimento) : null
  const cidade = extrairCidade(v.cidade)
  const tel = extrairTelefone(v.telefone)
  const email = extrairEmail(v.email)
  const erros: Partial<Record<Campo, string>> = {
    nome: !nome ? 'Escreve seu nome.' : !nome.temSobrenome ? 'Coloca o sobrenome também.' : undefined,
    nascimento: !data ? 'Use dia/mês/ano, tipo 12/03/2008.' : !data.plausivel ? 'Confere o ano?' : undefined,
    escolaridade: !v.escolaridade ? 'Escolhe uma opção.' : undefined,
    cidade: !cidade ? 'Qual a sua cidade?' : undefined,
    telefone: !tel ? 'WhatsApp com DDD, tipo (11) 91234-5678.' : undefined,
    email: !email ? 'Confere o e-mail.' : undefined,
    aceite: !v.aceite ? 'Marca aqui pra receber seu resultado.' : undefined,
  }
  const valido = Object.values(erros).every((e) => !e)
  const erro = (c: Campo) => (tocados.has(c) ? erros[c] : undefined)
  const tocar = (c: Campo) => setTocados((t) => (t.has(c) ? t : new Set(t).add(c)))
  const mudar = <K extends keyof typeof v>(c: K, valor: (typeof v)[K]) => setV((x) => ({ ...x, [c]: valor }))

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!valido || !nome || !data || !cidade || !tel || !email) {
      setTocados(new Set(Object.keys(erros) as Campo[]))
      const primeiro = (Object.keys(erros) as Campo[]).find((c) => erros[c])
      document.getElementById(`db-${primeiro}`)?.focus()
      return
    }
    const dados: Dados = {
      nome: nome.primeiro,
      nomeCompleto: nome.completo,
      nascimento: data.iso,
      idade: data.idade,
      escolaridade: v.escolaridade as Escolaridade,
      cidade: cidade.nome,
      telefone: tel.digitos,
      email: email.email,
      consentimento: { aceito: true, em: new Date().toISOString(), ...(autorizacao && { imagem: autorizacao }) },
    }
    salvarJogador(dados)
    setAbrindo(true)
    aoEnviar?.()
    window.setTimeout(() => aoDesbloquear(dados), 900)
  }

  return (
    <div className="db-fundo">
      <form className="db-carteirinha" data-abrindo={abrindo || undefined} onSubmit={enviar} noValidate aria-labelledby="db-titulo">
        <header>
          <span className="db-cadeado" aria-hidden="true">{abrindo ? <LockOpen size={22} /> : <Lock size={22} />}</span>
          <div>
            <h2 id="db-titulo">Seu resultado tá pronto</h2>
            <p>{chamada}</p>
          </div>
        </header>

        <Linha id="nome" rotulo="Nome" erro={erro('nome')}>
          <input id="db-nome" value={v.nome} autoComplete="name" autoCapitalize="words" onChange={(e) => mudar('nome', e.target.value)} onBlur={() => tocar('nome')} />
        </Linha>
        <Linha id="nascimento" rotulo="Nascimento" erro={erro('nascimento')}>
          <input id="db-nascimento" value={v.nascimento} placeholder="dd/mm/aaaa" inputMode="numeric" autoComplete="bday" onChange={(e) => mudar('nascimento', mascararData(e.target.value))} onBlur={() => tocar('nascimento')} />
        </Linha>
        <Linha id="escolaridade" rotulo="Estudos" erro={erro('escolaridade')}>
          <select id="db-escolaridade" data-vazio={!v.escolaridade || undefined} value={v.escolaridade} onChange={(e) => { mudar('escolaridade', e.target.value as Escolaridade); tocar('escolaridade') }} onBlur={() => tocar('escolaridade')}>
            <option value="" disabled>Escolha</option>
            {OPCOES_ESCOLARIDADE.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
          </select>
        </Linha>
        <Linha id="cidade" rotulo="Cidade" erro={erro('cidade')}>
          <input id="db-cidade" value={v.cidade} autoComplete="address-level2" autoCapitalize="words" onChange={(e) => mudar('cidade', e.target.value)} onBlur={() => tocar('cidade')} />
        </Linha>
        <Linha id="telefone" rotulo="WhatsApp" erro={erro('telefone')}>
          <input id="db-telefone" value={v.telefone} placeholder="(11) 91234-5678" inputMode="tel" autoComplete="tel-national" onChange={(e) => mudar('telefone', mascararTelefone(e.target.value))} onBlur={() => tocar('telefone')} />
        </Linha>
        <Linha id="email" rotulo="E-mail" erro={erro('email')}>
          <input id="db-email" type="email" value={v.email} inputMode="email" autoComplete="email" autoCapitalize="off" spellCheck={false} onChange={(e) => mudar('email', e.target.value.trim())} onBlur={() => tocar('email')} />
        </Linha>
        {email?.sugestao && (
          <button type="button" className="db-sugestao" onClick={() => mudar('email', email.sugestao!)}>
            Quis dizer <b>{email.sugestao}</b>?
          </button>
        )}

        <label className="db-aceite" data-erro={!!erro('aceite') || undefined}>
          <input id="db-aceite" type="checkbox" checked={v.aceite} onChange={(e) => { mudar('aceite', e.target.checked); tocar('aceite') }} />
          <span className="db-check" aria-hidden="true"><Check size={16} strokeWidth={3.2} /></span>
          <span>
            Quero receber meu resultado e novidades dos cursos do Grupo Anchieta por WhatsApp e e-mail.
            {autorizacao && <strong>{autorizacao}</strong>}
          </span>
        </label>
        <p className="db-termos">
          Ao confirmar, você concorda com os Termos de Uso e a Política de Privacidade. Usamos seus dados só para enviar o resultado e falar dos cursos, não compartilhamos com terceiros e você pode pedir para apagar quando quiser (LGPD).
        </p>

        <button type="submit" className="db-enviar" data-pronto={valido || undefined}>
          {abrindo ? <><LockOpen size={19} aria-hidden="true" /> Desbloqueado!</> : <><Lock size={18} aria-hidden="true" /> Desbloquear meu resultado</>}
        </button>
      </form>
    </div>
  )
}

function Linha({ id, rotulo, erro, children }: { id: string; rotulo: string; erro?: string; children: React.ReactNode }) {
  return (
    <div className="db-linha" data-erro={!!erro || undefined}>
      <label htmlFor={`db-${id}`}>{rotulo}</label>
      {children}
      {erro && <small role="alert">{erro}</small>}
    </div>
  )
}
