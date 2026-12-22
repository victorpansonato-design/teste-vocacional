/**
 * Motor da conversa inicial: o guia SEMPRE conduz.
 * A UI implementa o `Canal` (falar + esperar resposta); o motor decide o que dizer.
 * Cenários cobertos em motor.test.ts (fluxo feliz, correções, recusas, perguntas paralelas, silêncio, retomada).
 */
import { GUIAS, ROTEIRO, type ChaveFala, type GuiaId } from './roteiro'
import {
  OPCOES_ESCOLARIDADE, extrairCampo, extrairCidade, extrairData, extrairEmail, extrairEscolaridade, extrairNome,
  extrairTelefone, faixaEtaria, intencaoGlobal, normalizar, pedeTermos, simOuNao,
  type CampoCorrigivel, type Escolaridade, type IntencaoGlobal,
} from './entender'

export type Dados = {
  nome?: string
  nomeCompleto?: string
  nascimento?: string
  idade?: number
  escolaridade?: Escolaridade
  cidade?: string
  telefone?: string
  email?: string
  consentimento?: { aceito: boolean; em: string; /** O texto da autorização de uso de imagem que a pessoa aceitou. */ imagem?: string }
}

export type Campo = 'nome' | 'nascimento' | 'escolaridade' | 'cidade' | 'telefone' | 'email' | 'consentimento' | 'resumo' | 'confirmar' | 'comecar'

export type Opcao = { valor: string; rotulo: string }

export type Espera = {
  campo: Campo
  placeholder: string
  teclado?: 'text' | 'email' | 'tel' | 'numeric'
  autocomplete?: string
  opcoes?: Opcao[]
  /** A UI deve abrir o teclado em vez do microfone (e-mail, ou após falhas de voz). */
  preferirTeclado?: boolean
}

export type Entrada =
  | { tipo: 'texto'; texto: string; via: 'voz' | 'teclado' }
  | { tipo: 'opcao'; valor: string; rotulo: string }
  | { tipo: 'silencio' }

/** `dinamica`: o texto tem variáveis (nome, cidade…) e não existe pré-gravado. */
export type Fala = { chave: ChaveFala; indice: number; texto: string; guia: GuiaId; dinamica: boolean }

export interface Canal {
  falar(fala: Fala): Promise<void>
  esperar(espera: Espera): Promise<Entrada>
  /** Mostra algo visual sem fala (ex.: cartão de resumo, termos). */
  mostrar?(tipo: 'resumo' | 'termos', dados: Dados): void
  /** O motor pediu para trocar o modo (ex.: usuário disse "quero digitar"). */
  trocarModo?(modo: 'texto'): void
  /** Falas dinâmicas que provavelmente vêm a seguir: a UI pode gerar o áudio antes (sem espera). */
  antecipar?(falas: Fala[]): void
}

/** O interpretador já respondeu (ex.: "essa data parece estranha"): só espera de novo, sem outra bronca. */
const JA_RESPONDI = Symbol('ja-respondi')
type Interpretado<T> = T | null | typeof JA_RESPONDI

const SIM_NAO: Opcao[] = [{ valor: 'sim', rotulo: 'Isso' }, { valor: 'nao', rotulo: 'Corrigir' }]

/** Perguntas paralelas que pedem um "Mas voltando…" antes de refazer a pergunta. */
const INFORMATIVAS = new Set<IntencaoGlobal>(['quem_e_voce', 'e_robo', 'preco', 'cursos', 'quanto_tempo', 'por_que_dados', 'ajuda'])

const CAMPOS_RESUMO: Opcao[] = [
  { valor: 'nome', rotulo: 'Nome' }, { valor: 'nascimento', rotulo: 'Nascimento' }, { valor: 'escolaridade', rotulo: 'Estudos' },
  { valor: 'cidade', rotulo: 'Cidade' }, { valor: 'telefone', rotulo: 'WhatsApp' }, { valor: 'email', rotulo: 'E-mail' },
]

export class Motor {
  private ultimas = new Map<string, number>()
  dados: Dados
  private guia: GuiaId
  private canal: Canal
  private modo: 'voz' | 'texto'
  private aoAtualizar: (d: Dados) => void
  private aleatorio: () => number

  constructor(guia: GuiaId, canal: Canal, modo: 'voz' | 'texto', inicial: Dados = {}, aoAtualizar: (d: Dados) => void = () => {}, aleatorio = Math.random) {
    this.guia = guia
    this.canal = canal
    this.modo = modo
    this.aoAtualizar = aoAtualizar
    this.aleatorio = aleatorio
    this.dados = { ...inicial }
  }

  /** A UI avisa quando o usuário troca de modo pelos botões. */
  definirModo(modo: 'voz' | 'texto') {
    this.modo = modo
  }

  // ───────────── fala ─────────────

  private escolher(chave: ChaveFala) {
    const falas = ROTEIRO[chave] as string[] | Record<GuiaId, string[]>
    const lista = Array.isArray(falas) ? falas : falas[this.guia]
    const anterior = this.ultimas.get(chave)
    let i = Math.floor(this.aleatorio() * lista.length)
    if (lista.length > 1 && i === anterior) i = (i + 1) % lista.length
    this.ultimas.set(chave, i)
    return { indice: i, bruto: lista[i] }
  }

  private interpolar(t: string) {
    const v: Record<string, string> = {
      nome: this.dados.nome ?? '',
      nome_completo: this.dados.nomeCompleto ?? '',
      cidade: this.dados.cidade ?? '',
      email: this.dados.email ?? '',
    }
    return t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '')
  }

  /** Fala uma frase do roteiro. Usado também pela UI para avisos (ex.: microfone negado). */
  async dizer(chave: ChaveFala, extra?: Partial<Dados>) {
    const { indice, bruto } = this.escolher(chave)
    const antes = this.dados
    if (extra) this.dados = { ...this.dados, ...extra }
    const texto = this.interpolar(bruto)
    this.dados = antes
    await this.canal.falar({ chave, indice, texto, guia: this.guia, dinamica: /\{\w+\}/.test(bruto) })
  }

  /** Prepara o áudio de todas as variações de uma fala dinâmica (ex.: "Prazer, {nome}!") antes de dizê-la. */
  private antecipar(chave: ChaveFala) {
    if (!this.canal.antecipar) return
    const falas = ROTEIRO[chave] as string[] | Record<GuiaId, string[]>
    const lista = Array.isArray(falas) ? falas : falas[this.guia]
    this.canal.antecipar(lista.map((bruto, indice) => ({ chave, indice, texto: this.interpolar(bruto), guia: this.guia, dinamica: /\{\w+\}/.test(bruto) })).filter((f) => f.dinamica))
  }

  private salvar(parcial: Dados) {
    this.dados = { ...this.dados, ...parcial }
    this.aoAtualizar(this.dados)
  }

  // ───────────── laço genérico de pergunta ─────────────

  /**
   * Pergunta e só devolve quando `interpretar` aceitar a resposta.
   * Silêncio, perguntas paralelas e respostas inválidas são tratados aqui, sempre voltando ao ponto.
   * `estruturado`: respostas com formato (data, telefone, e-mail) são interpretadas ANTES das perguntas
   * paralelas — "tchau@gmail.com" é um e-mail, não uma despedida.
   */
  private async perguntar<T>(
    pergunta: ChaveFala,
    espera: Espera,
    interpretar: (e: Entrada) => Promise<Interpretado<T>> | Interpretado<T>,
    invalida: ChaveFala = 'global.nao_entendi',
    estruturado = false,
  ): Promise<T> {
    await this.dizer(pergunta)
    let silencios = 0
    let falhas = 0
    for (;;) {
      const preferirTeclado = espera.preferirTeclado || falhas >= 2 || silencios >= 2
      const e = await this.canal.esperar({ ...espera, preferirTeclado })
      // toque atrasado num botão que já não é desta pergunta: ignora e continua esperando
      if (e.tipo === 'opcao' && !espera.opcoes?.some((o) => o.valor === e.valor)) continue

      if (e.tipo === 'silencio') {
        silencios++
        await this.dizer(silencios === 1 ? 'global.silencio.1' : 'global.silencio.2')
        continue
      }

      let r: Interpretado<T> = null
      if (estruturado || e.tipo === 'opcao') r = await interpretar(e)
      if (r === null && e.tipo === 'texto') {
        const g = intencaoGlobal(e.texto)
        if (g) {
          if ((await this.tratarGlobal(g)) === 'refazer') await this.dizer(pergunta)
          continue
        }
        if (!estruturado) r = await interpretar(e)
      }
      if (r === JA_RESPONDI) { falhas++; continue }
      if (r !== null) return r
      falhas++
      await this.dizer(invalida)
      // segunda falha na voz: oferece o teclado (que passa a abrir sozinho)
      if (falhas === 2 && e.tipo === 'texto' && e.via === 'voz') await this.dizer('global.silencio.2')
    }
  }

  /** Responde perguntas paralelas. 'refazer' = refaz a pergunta; 'aguardar' = só espera de novo. */
  private async tratarGlobal(g: IntencaoGlobal): Promise<'refazer' | 'aguardar'> {
    if (g === 'modo_texto') {
      if (this.modo === 'voz') {
        this.modo = 'texto'
        this.canal.trocarModo?.('texto')
        await this.dizer('global.modo_texto')
      }
      return 'refazer'
    }
    if (g === 'pausar') {
      await this.dizer('global.pausar')
      return 'aguardar'
    }
    await this.dizer(`global.${g}` as ChaveFala)
    if (INFORMATIVAS.has(g)) await this.dizer('global.voltar_ao_ponto')
    return 'refazer'
  }

  private texto(e: Entrada) {
    return e.tipo === 'texto' ? e.texto : e.tipo === 'opcao' ? e.rotulo : ''
  }

  // ───────────── etapas ─────────────

  async abertura() {
    await this.dizer('abertura.oi')
    await this.dizer('abertura.proposta')
    await this.dizer(this.modo === 'voz' ? 'abertura.como_funciona.voz' : 'abertura.como_funciona.texto')
    await this.dizer('abertura.antes_do_jogo')
  }

  async etapaNome(pergunta: ChaveFala = 'nome.pergunta'): Promise<void> {
    const espera: Espera = { campo: 'nome', placeholder: 'Seu nome completo', autocomplete: 'name' }
    const nome = await this.perguntar(pergunta, espera, (e) => {
      const n = extrairNome(this.texto(e))
      return n ? { ...n, via: e.tipo === 'texto' ? e.via : 'teclado' } : null
    }, 'nome.invalido')

    if (!nome.temSobrenome) {
      this.salvar({ nome: nome.primeiro })
      const sob = await this.perguntar('nome.so_primeiro', { ...espera, placeholder: 'Seu sobrenome', autocomplete: 'family-name' }, (e) => extrairNome(this.texto(e)), 'nome.invalido')
      // a pessoa repetiu o nome inteiro ("Lucas Silva") em vez de só o sobrenome
      const completo = normalizar(sob.primeiro) === normalizar(nome.primeiro) && sob.temSobrenome ? sob.completo : `${nome.completo} ${sob.completo}`
      this.salvar({ nomeCompleto: completo })
      return
    }

    this.salvar({ nome: nome.primeiro, nomeCompleto: nome.completo })
    this.antecipar('nome.reacao') // fica pronto enquanto a pessoa confirma
    // Na voz, nomes costumam vir errados do reconhecimento: confirma.
    if (nome.via === 'voz') {
      const ok = await this.perguntar('nome.confirmar', { campo: 'confirmar', placeholder: 'Sim ou não', opcoes: SIM_NAO }, (e) => (e.tipo === 'opcao' ? e.valor : simOuNao(this.texto(e))))
      if (ok === 'nao') {
        this.salvar({ nome: undefined, nomeCompleto: undefined })
        await this.dizer('nome.corrigir')
        return this.etapaNome('nome.de_novo')
      }
    }
    await this.dizer('nome.reacao')
  }

  async etapaNascimento() {
    const r = await this.perguntar('nascimento.pergunta', { campo: 'nascimento', placeholder: 'DD/MM/AAAA', teclado: 'numeric', autocomplete: 'bday' }, async (e) => {
      const d = extrairData(this.texto(e))
      if (!d) return null
      if (!d.plausivel) { await this.dizer('nascimento.improvavel'); return JA_RESPONDI }
      return d
    }, 'nascimento.invalido', true)
    this.salvar({ nascimento: r.iso, idade: r.idade })
    await this.dizer(`nascimento.reacao.${faixaEtaria(r.idade)}` as ChaveFala)
  }

  async etapaEscolaridade() {
    const r = await this.perguntar('escolaridade.pergunta', { campo: 'escolaridade', placeholder: 'Ou escreva aqui', opcoes: OPCOES_ESCOLARIDADE }, (e) =>
      e.tipo === 'opcao' ? (e.valor as Escolaridade) : extrairEscolaridade(this.texto(e)), 'escolaridade.ajuda')
    this.salvar({ escolaridade: r })
    await this.dizer(`escolaridade.reacao.${r}` as ChaveFala)
  }

  async etapaCidade() {
    const r = await this.perguntar('cidade.pergunta', { campo: 'cidade', placeholder: 'Sua cidade', autocomplete: 'address-level2' }, (e) => extrairCidade(this.texto(e)), 'cidade.invalida')
    this.salvar({ cidade: r.nome })
    await this.dizer(`cidade.reacao.${r.relacao}` as ChaveFala)
  }

  async etapaTelefone() {
    await this.dizer('telefone.porque')
    const r = await this.perguntar('telefone.pergunta', { campo: 'telefone', placeholder: '(11) 99999-9999', teclado: 'tel', autocomplete: 'tel-national' }, (e) => extrairTelefone(this.texto(e)), 'telefone.invalido', true)
    this.salvar({ telefone: r.formatado })
    await this.dizer('telefone.reacao')
  }

  async etapaEmail() {
    const espera: Espera = { campo: 'email', placeholder: 'voce@email.com', teclado: 'email', autocomplete: 'email', preferirTeclado: true }
    let r = await this.perguntar('email.pergunta', espera, (e) => extrairEmail(this.texto(e)), 'email.invalido', true)
    if (r.sugestao) {
      const sugestao = r.sugestao
      const ok = await this.perguntarSugestao(sugestao)
      if (ok === 'sim') r = { email: sugestao }
    }
    this.salvar({ email: r.email })
    await this.dizer('email.reacao')
  }

  private async perguntarSugestao(sugestao: string) {
    // a fala usa o e-mail sugerido (ainda não salvo)
    const antes = this.dados
    this.dados = { ...this.dados, email: sugestao }
    try {
      return await this.perguntar('email.sugestao', { campo: 'confirmar', placeholder: 'Sim ou não', opcoes: [{ valor: 'sim', rotulo: 'Isso, corrige' }, { valor: 'nao', rotulo: 'Não, tá certo' }] }, (e) =>
        e.tipo === 'opcao' ? e.valor : simOuNao(this.texto(e)))
    } finally {
      this.dados = { ...this.dados, email: antes.email }
    }
  }

  async etapaConsentimento() {
    let recusas = 0
    let termosMostrados = false
    let pergunta: ChaveFala = 'consentimento.pergunta'
    for (;;) {
      const opcoes: Opcao[] = [{ valor: 'sim', rotulo: recusas >= 2 ? 'Autorizar' : 'Pode sim' }, { valor: 'termos', rotulo: 'Ler os termos' }]
      const r = await this.perguntar(pergunta, { campo: 'consentimento', placeholder: 'Sim ou não', opcoes }, (e) => {
        if (e.tipo === 'opcao') return e.valor
        const t = this.texto(e)
        return pedeTermos(t) && simOuNao(t) !== 'sim' ? 'termos' : simOuNao(t)
      })
      if (r === 'sim') {
        this.salvar({ consentimento: { aceito: true, em: new Date().toISOString() } })
        await this.dizer('consentimento.sim')
        return
      }
      if (r === 'termos') {
        if (!termosMostrados) this.canal.mostrar?.('termos', this.dados)
        termosMostrados = true
        pergunta = 'consentimento.termos'
        continue
      }
      recusas++
      pergunta = recusas >= 2 ? 'consentimento.recusa_final' : 'consentimento.nao'
    }
  }

  async etapaResumo(): Promise<void> {
    this.canal.mostrar?.('resumo', this.dados)
    const r = await this.perguntar('resumo.pergunta', { campo: 'resumo', placeholder: 'Tudo certo?', opcoes: [{ valor: 'sim', rotulo: 'Tudo certo' }, { valor: 'nao', rotulo: 'Corrigir algo' }] }, (e): string | null => {
      if (e.tipo === 'opcao') return e.valor
      const t = this.texto(e)
      const campo = extrairCampo(t)
      // "o e-mail tá errado" já diz o que corrigir
      if (campo && simOuNao(t) !== 'sim') return `campo:${campo}`
      return simOuNao(t)
    })
    if (r === 'sim') return

    let qual: CampoCorrigivel
    if (r.startsWith('campo:')) qual = r.slice(6) as CampoCorrigivel
    else qual = await this.perguntar('resumo.corrigir', { campo: 'resumo', placeholder: 'O que corrigir?', opcoes: CAMPOS_RESUMO }, (e) =>
      e.tipo === 'opcao' ? (e.valor as CampoCorrigivel) : extrairCampo(this.texto(e)))
    const etapas: Record<CampoCorrigivel, () => Promise<void>> = {
      nome: () => this.etapaNome(), nascimento: () => this.etapaNascimento(), escolaridade: () => this.etapaEscolaridade(),
      cidade: () => this.etapaCidade(), telefone: () => this.etapaTelefone(), email: () => this.etapaEmail(),
    }
    await etapas[qual]()
    return this.etapaResumo()
  }

  async transicao() {
    await this.dizer('transicao.pronto')
    for (let primeira = true; ; primeira = false) {
      const r = await this.perguntar(primeira ? 'transicao.convite' : 'transicao.ainda_nao', { campo: 'comecar', placeholder: 'Bora?', opcoes: [{ valor: 'sim', rotulo: 'Bora!' }] }, (e) =>
        e.tipo === 'opcao' ? e.valor : simOuNao(this.texto(e)))
      if (r === 'sim') return
    }
  }

  /** Roda a conversa inteira, pulando o que já foi preenchido (retomada). */
  async rodar(retomando = false) {
    if (retomando) await this.dizer('global.retorno')
    else await this.abertura()
    if (!this.dados.nomeCompleto) await this.etapaNome()
    if (!this.dados.nascimento) await this.etapaNascimento()
    if (!this.dados.escolaridade) await this.etapaEscolaridade()
    if (!this.dados.cidade) await this.etapaCidade()
    if (!this.dados.telefone) await this.etapaTelefone()
    if (!this.dados.email) await this.etapaEmail()
    if (!this.dados.consentimento?.aceito) await this.etapaConsentimento()
    await this.etapaResumo()
    await this.transicao()
    return this.dados
  }
}

export const nomeGuia = (g: GuiaId) => GUIAS[g].nome
