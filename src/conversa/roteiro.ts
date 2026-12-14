/**
 * Arsenal de falas da conversa inicial.
 *
 * Regras de escrita (estilo "voice" do ChatGPT, com o jeito Anchieta):
 *  - Frases curtas. Uma ideia por frase. Máximo ~2 frases antes de devolver a vez.
 *  - O guia SEMPRE termina a fala apontando o próximo passo (pergunta ou convite).
 *  - Gíria leve e atemporal ("bora", "de boa"). Nada de meme datado.
 *  - NUNCA falar de duração ("dez minutos"): quem ouve tempo, desiste. (decisão do cliente)
 *  - Sem emoji (a voz não lê emoji e no texto fica com cara de bot barato).
 *  - Nunca usar adjetivo com gênero para o usuário ("bem-vindo/a"): a gente não sabe.
 *  - Falas com {nome}/{cidade} são DINÂMICAS: o áudio é gerado à parte (ver docs/pesquisa/voz.md).
 *  - Toda chave tem 2+ variações para a conversa não soar repetida.
 *
 * Cada variação vira um arquivo de áudio por voz: /audio/<guia>/<chave>.<n>.mp3
 */

export type GuiaId = 'nina' | 'theo'

export const GUIAS: Record<GuiaId, { nome: string; artigo: 'a' | 'o'; descricao: string; cor: 'rosa' | 'azul' }> = {
  // ordem = ordem no carrossel; o primeiro é o guia principal (azul)
  theo: { nome: 'Theo', artigo: 'o', descricao: 'Calmo, bem-humorado e bom de papo', cor: 'azul' },
  nina: { nome: 'Nina', artigo: 'a', descricao: 'Direta, curiosa e manda a real', cor: 'rosa' },
}

/** Falas que mudam conforme o guia (concordância de gênero do próprio guia). */
type PorGuia = { nina: string[]; theo: string[] }
type Falas = string[] | PorGuia

export const ROTEIRO = {
  // ───────────────────────────── ABERTURA ─────────────────────────────
  'abertura.oi': {
    // aprovado de ouvido: com "Prazer" antes, o "Nina" sai com a tônica certa (e não "Niná")
    nina: ['Oi! Prazer, eu sou a Nina.', 'Oi, oi! Prazer, eu sou a Nina.'],
    theo: ['E aí! Eu sou o Theo.'],
  },
  'abertura.proposta': [
    'Vou te acompanhar no seu teste vocacional. E aqui não existe resposta errada.',
    'Eu vou te guiar no teste vocacional. E aqui não tem resposta certa nem errada.',
  ],
  'abertura.como_funciona.voz': [
    'Pode falar comigo normalmente. Se preferir, também dá pra digitar ali embaixo.',
    'É só conversar comigo. E se bater vergonha de falar, pode digitar, de boa.',
  ],
  'abertura.como_funciona.texto': [
    'É só ir respondendo por aqui. Bem tranquilo.',
    'Vai respondendo por aqui mesmo, no seu tempo.',
  ],
  'abertura.antes_do_jogo': [
    'Antes da parte divertida, preciso te conhecer um pouquinho.',
    'Mas antes do jogo, deixa eu te conhecer melhor.',
  ],

  // ───────────────────────────── NOME ─────────────────────────────
  'nome.pergunta': [
    'Qual é o seu nome completo?',
    'Pra começar, me fala seu nome completo?',
  ],
  'nome.de_novo': [
    'Qual é o seu nome completo?',
    'Me fala de novo seu nome completo?',
  ],
  'nome.so_primeiro': [
    'Prazer, {nome}! E o sobrenome?',
    'Boa, {nome}! Me fala o sobrenome também?',
  ],
  'nome.reacao': [
    'Prazer, {nome}!',
    'Muito prazer, {nome}.',
    '{nome}, anotado. Nome forte, hein.',
  ],
  'nome.confirmar': [
    'Só pra garantir: é {nome_completo}, certo?',
    'Deixa eu ver se entendi: {nome_completo}. Isso?',
  ],
  'nome.corrigir': [
    // "Opa" a Nina pronunciava "Pop" (auditoria por transcrição)
    'Ih, foi mal. Vamos de novo.',
    'Beleza, sem problema.',
  ],
  'nome.invalido': [
    'Hum, acho que não peguei seu nome direito. Pode repetir?',
    'Não entendi bem. Qual é o seu nome mesmo?',
  ],

  // ───────────────────────────── NASCIMENTO ─────────────────────────────
  'nascimento.pergunta': [
    'Quando você nasceu? Dia, mês e ano.',
    'E sua data de nascimento? Dia, mês e ano.',
  ],
  'nascimento.invalido': [
    'Essa data não fechou pra mim. Pode repetir? Tipo: doze de março de dois mil e oito.',
    'Hum, não consegui entender a data. Tenta assim: dia, mês e ano.',
  ],
  'nascimento.improvavel': [
    'Será? Essa data parece meio fora da curva. Confere pra mim?',
    'Hum, acho que essa data saiu errada. Pode conferir?',
  ],
  'nascimento.reacao.jovem': [
    'Boa! Quem começa a pensar nisso cedo sai na frente.',
    'Show. Pensar nisso agora é jogada de mestre.',
  ],
  'nascimento.reacao.adulto': [
    'Fechou. Fase perfeita pra decidir o próximo passo.',
    'Boa. Momento certo pra isso.',
  ],
  'nascimento.reacao.experiente': [
    'Que legal. Nunca é tarde pra se descobrir de novo.',
    'Massa. Recomeçar exige coragem, e você tá aqui.',
  ],

  // ───────────────────────────── ESCOLARIDADE ─────────────────────────────
  'escolaridade.pergunta': [
    'E nos estudos, em que fase você tá agora?',
    'Me conta: em que fase dos estudos você tá?',
  ],
  'escolaridade.ajuda': [
    'Pode escolher uma das opções aqui embaixo, ou só me falar.',
    'Se ficar mais fácil, é só tocar numa das opções.',
  ],
  'escolaridade.reacao.fundamental': [
    'Começando cedo, que demais. Quem pensa nisso agora sai na frente.',
    'Ainda no fundamental? Curiosidade boa essa, hein.',
  ],
  'escolaridade.reacao.em_incompleto': [
    'Tudo bem. Cada um tem seu tempo, e sempre dá pra retomar.',
    'De boa. Dá pra retomar, e eu te ajudo a achar o caminho.',
  ],
  'escolaridade.reacao.em_cursando': [
    'Ensino médio ainda, boa. Dá tempo de explorar bastante.',
    'Boa, ainda no ensino médio. Melhor hora pra pensar nisso.',
  ],
  'escolaridade.reacao.em_completo': [
    'Fase do "e agora?". Relaxa, é exatamente pra isso que eu tô aqui.',
    'Terminou o médio. Agora é escolher o próximo passo, e eu te ajudo.',
  ],
  'escolaridade.reacao.tecnico': [
    'Técnico é uma baita base. Vamos ver o que combina com isso.',
    'Curso técnico, boa. Já tem uma bagagem e tanto.',
  ],
  'escolaridade.reacao.sup_cursando': [
    'Já tá na faculdade? Bateu a dúvida, né? Super normal.',
    'Faculdade em andamento. Vamos ver se ela combina mesmo com você.',
  ],
  'escolaridade.reacao.sup_completo': [
    'Diploma na mão, e buscando mais. Respeito.',
    'Já tem diploma, e quer ir além. Gosto disso.',
  ],

  // ───────────────────────────── CIDADE ─────────────────────────────
  'cidade.pergunta': [
    'E você mora em qual cidade?',
    'De que cidade você fala comigo?',
  ],
  'cidade.reacao.jundiai': [
    'Jundiaí! Então a Anchieta é praticamente sua vizinha.',
    'Jundiaí, aí sim. Pertinho da gente.',
  ],
  'cidade.reacao.regiao': [
    '{cidade}! Pertinho de Jundiaí, hein.',
    '{cidade}, boa. Bem perto da Anchieta.',
  ],
  'cidade.reacao.outra': [
    '{cidade}, anotado.',
    'Boa, {cidade}.',
  ],
  'cidade.invalida': [
    'Não peguei o nome da cidade. Pode repetir?',
    'Hum, qual cidade mesmo?',
  ],

  // ───────────────────────────── TELEFONE ─────────────────────────────
  'telefone.pergunta': [
    // aprovado de ouvido: "zap" soa natural; "WhatsApp" a voz lia "whotip"
    'Me passa o seu zap, com DDD?',
    'Qual é o seu zap? Com DDD, tá?',
  ],
  'telefone.porque': [
    'É só pra te mandar o resultado. Sem spam, prometo.',
    'Uso só pra te enviar o resultado. Nada de spam.',
  ],
  'telefone.invalido': [
    'Acho que faltou algum número aí. Confere pra mim? Com DDD.',
    'Esse número não fechou. Pode mandar de novo, com DDD?',
  ],
  'telefone.reacao': [
    'Anotado.',
    // "Fechou." sozinho saía "Deixou?"/"É show?" na voz (auditoria por transcrição): com contexto sai certo
    'Fechou, tá anotado.',
  ],

  // ───────────────────────────── E-MAIL ─────────────────────────────
  'email.pergunta': [
    'Agora, seu melhor e-mail. Esse é melhor digitar, que e-mail falado sempre sai torto.',
    'Qual é o seu e-mail? Esse eu recomendo digitar, fica mais certinho.',
  ],
  'email.invalido': [
    'Esse e-mail parece incompleto. Dá uma conferida?',
    'Hum, acho que tem algo faltando nesse e-mail.',
  ],
  'email.sugestao': [
    'Você quis dizer {email}?',
    'Acho que é {email}, né?',
  ],
  'email.reacao': [
    'Perfeito. É pra lá que vai seu resultado.',
    'Show. Seu resultado vai chegar aí.',
  ],

  // ───────────────────────────── CONSENTIMENTO (LGPD) ─────────────────────────────
  'consentimento.pergunta': [
    'Última coisinha: posso usar esses dados pra te mandar o resultado e te contar sobre os cursos da Anchieta?',
    'Pra fechar: você autoriza a gente a usar esses dados pra enviar seu resultado e falar sobre os cursos?',
  ],
  'consentimento.sim': {
    nina: ['Valeu pela confiança.', 'Obrigada pela confiança.'],
    theo: ['Valeu pela confiança.', 'Obrigado pela confiança.'],
  },
  'consentimento.nao': [
    'Tranquilo. Só que sem essa autorização eu não consigo te enviar o resultado. Posso contar com ela?',
    'Sem problema. Mas sem ela eu não consigo te mandar o resultado. Autoriza?',
  ],
  'consentimento.recusa_final': [
    'Tudo bem, respeito sua escolha. Se mudar de ideia, é só tocar em autorizar.',
    'Sem problema. Se mudar de ideia, é só tocar em autorizar que a gente segue.',
  ],
  'consentimento.termos': [
    'Claro. Abri os termos aqui pra você. Quando terminar, é só me dizer.',
    'Tá aqui embaixo, bem resumido. Quando quiser, me fala se autoriza.',
  ],

  // ───────────────────────────── RESUMO ─────────────────────────────
  'resumo.pergunta': [
    'Confere se tá tudo certo aqui?',
    'Dá uma olhada rápida se tá tudo certinho.',
  ],
  'resumo.corrigir': [
    'Beleza. O que você quer corrigir?',
    'Sem stress. O que tá errado?',
  ],

  // ───────────────────────────── TRANSIÇÃO PRO JOGO ─────────────────────────────
  'transicao.pronto': [
    'Pronto, a parte chata acabou.',
    'Fechou, burocracia concluída.',
  ],
  'transicao.convite': [
    'Agora vem a parte boa: um jogo rápido pra descobrir o que combina com você. Bora?',
    'Agora começa o jogo. Sem prova, só escolhas. Partiu?',
  ],
  'transicao.ainda_nao': [
    'De boa. Quando quiser, é só dizer bora.',
    'Sem pressa. Tô aqui quando você quiser.',
  ],

  // ═════════════════════════ GLOBAIS (valem em qualquer etapa) ═════════════════════════
  'global.silencio.1': [
    'Tô por aqui ainda.',
    'Sem pressa, tô te esperando.',
  ],
  'global.silencio.2': [
    'Se preferir, pode digitar ali embaixo.',
    'Se tiver difícil falar agora, dá pra digitar.',
  ],
  'global.nao_entendi': [
    'Não peguei direito. Pode repetir?',
    'Desculpa, não entendi. Fala de novo?',
    'Hum, não captei. Repete pra mim?',
  ],
  'global.voltar_ao_ponto': [
    'Mas voltando…',
    'Enfim, voltando aqui…',
    'Bom, bora seguir.',
  ],
  'global.quem_e_voce': {
    nina: ['Eu sou a Nina, a guia do teste vocacional da Anchieta. Tô aqui pra te ajudar a descobrir seu caminho.'],
    theo: ['Eu sou o Theo, o guia do teste vocacional da Anchieta. Tô aqui pra te ajudar a descobrir seu caminho.'],
  },
  'global.e_robo': {
    nina: [
      'Sou uma guia virtual, sim. Mas o teste foi feito por gente de verdade, com base em psicologia vocacional.',
      'Sou virtual, sim. Mas quem montou o teste foi uma equipe de verdade da Anchieta.',
    ],
    theo: [
      'Sou um guia virtual, sim. Mas o teste foi feito por gente de verdade, com base em psicologia vocacional.',
      'Sou virtual, sim. Mas quem montou o teste foi uma equipe de verdade da Anchieta.',
    ],
  },
  'global.preco': [
    'O teste é cem por cento gratuito. Sobre mensalidade e bolsas, a equipe da Anchieta te passa tudo no final.',
    'O teste é de graça. Valores e bolsas a equipe te conta no final, prometo.',
  ],
  'global.cursos': [
    'Boa pergunta. Os cursos que mais combinam com você aparecem no resultado.',
    'Isso é justamente o que o teste vai te mostrar. Segura a curiosidade.',
  ],
  'global.quanto_tempo': [
    'Passa voando, prometo. E a melhor parte ainda vem: o jogo.',
    'Relaxa, é bem tranquilo. E logo, logo vem o jogo.',
  ],
  'global.por_que_dados': [
    'É pra te mandar o resultado e montar seu perfil. Seus dados ficam protegidos, conforme a LGPD.',
    'Preciso disso pra te enviar o resultado. Fica tudo protegido, segundo a LGPD.',
  ],
  'global.nao_quero_informar': [
    'Entendo. Sem isso eu não consigo te enviar o resultado, mas fica tudo protegido.',
    'É normal ficar com o pé atrás. É só pra te mandar o resultado, e tudo fica protegido pela LGPD.',
  ],
  'global.zoeira': [
    'Haha, adorei.',
    'Haha, boa.',
  ],
  'global.ofensa': [
    'Vou fingir que não ouvi.',
    'Ei, vamos manter a vibe boa.',
  ],
  'global.elogio': {
    nina: ['Ah, valeu! Você também tá mandando bem.', 'Ai, obrigada! Mas quem brilha aqui é você.'],
    theo: ['Ah, valeu! Você também tá mandando bem.', 'Opa, obrigado! Mas quem brilha aqui é você.'],
  },
  'global.cansado': [
    'Falta pouco, prometo. E a parte do jogo é bem mais divertida.',
    'Aguenta firme, tá quase. O melhor vem depois.',
  ],
  'global.ajuda': [
    'É simples: eu pergunto, você responde, falando ou digitando. Depois vem o jogo e o resultado.',
    'Você responde umas perguntinhas, joga um pouco, e no final recebe seu perfil e os cursos que combinam com você.',
  ],
  'global.pausar': [
    'Tudo bem. Seu progresso fica salvo aqui. Quando voltar, a gente continua.',
    'Pode ir. Quando voltar, seguimos de onde paramos.',
  ],
  'global.retorno': [
    'Voltou! Bora continuar de onde parou.',
    'Que bom te ver de novo. Seguindo de onde paramos.',
  ],
  'global.microfone_negado': [
    'Parece que eu não consigo te ouvir. Sem stress, dá pra seguir digitando.',
    'Não tô conseguindo acessar o microfone. Vamos por texto, então.',
  ],
  'global.modo_texto': [
    'Beleza, vamos por texto.',
    'Fechou, seguimos por escrito.',
  ],
  'global.modo_voz': [
    'Pronto, agora tô te ouvindo.',
    'Beleza, pode falar.',
  ],
  'global.repetir': [
    'Claro.',
    'Sem problema.',
  ],
  'global.voz_falhou': [
    'Tô com dificuldade pra te ouvir agora. Bora seguir digitando?',
    'A minha audição oscilou aqui. Vamos seguir por texto, beleza?',
  ],
} satisfies Record<string, Falas>

export type ChaveFala = keyof typeof ROTEIRO

/** Falas cujo texto contém variáveis (o áudio precisa de tratamento dinâmico). */
export function ehDinamica(texto: string) {
  return /\{[a-z_]+\}/.test(texto)
}

/** Lista plana de todas as falas, para gerar áudio em lote. */
export function listarFalas(guia: GuiaId) {
  const saida: { chave: ChaveFala; indice: number; texto: string; dinamica: boolean }[] = []
  for (const [chave, falas] of Object.entries(ROTEIRO) as [ChaveFala, Falas][]) {
    const lista = Array.isArray(falas) ? falas : falas[guia]
    lista.forEach((texto, indice) => saida.push({ chave, indice, texto, dinamica: ehDinamica(texto) }))
  }
  return saida
}
