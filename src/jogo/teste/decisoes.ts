/**
 * As decisões do teste vocacional (desenho em docs/pesquisa/desenho-teste.md).
 *
 * Cada opção é uma evidência de interesse: pesos nos tipos RIASEC de Holland (R realista, I investigativo,
 * A artístico, S social, E empreendedor, C convencional) e nas áreas. Convenção: tipo principal 1, secundário
 * 0,5. As frases seguem as regras do roteiro: curtas, faladas, sem gênero para quem joga, e nenhuma reação
 * elogia uma opção mais que outra (não há resposta certa).
 *
 * `pergunta` e `reacao` são faladas pelo guia (gravadas por scripts/gerar-audios-jogo.mjs).
 * `evidencia` aparece no resultado, explicando por que um curso foi sugerido.
 */
export const TIPOS = ['R', 'I', 'A', 'S', 'E', 'C'] as const
export type Tipo = (typeof TIPOS)[number]

export const AREAS = ['saude', 'tecnologia', 'engenharias', 'negocios', 'direito', 'comunicacao', 'educacao', 'humanas'] as const
export type Area = (typeof AREAS)[number]

export type Opcao = {
  id: string
  /** Texto do cartão (curto). */
  rotulo: string
  foto: string
  tipos: Partial<Record<Tipo, number>>
  areas: Partial<Record<Area, number>>
  /** Frase do resultado: o que a pessoa fez, no passado, com o lugar. */
  evidencia: string
  /** O que o guia responde depois da escolha. */
  reacao: string
}

export type SalaId = 'oficina' | 'laboratorio' | 'atelie' | 'auditorio' | 'biblioteca' | 'enfermaria' | 'terraco' | 'sala-de-aula' | 'janela'

export type Decisao = {
  id: string
  sala: SalaId
  /** Nome da sala no mapa do prédio. */
  nomeSala: string
  pergunta: string
  /** Pergunta curta, escrita sobre a grade (quando o balão do guia não cabe). */
  titulo?: string
  opcoes: Opcao[]
  /** Quantas opções podem ser escolhidas (padrão 1). */
  escolhas?: number
}

const foto = (id: string) => `/jogo/escolhas/${id}.webp`

export const DECISOES: Decisao[] = [
  {
    id: 'oficina',
    sala: 'oficina',
    nomeSala: 'Oficina',
    pergunta: 'A ideia é criar um botão pra pedir ajuda. Por onde você começaria?',
    opcoes: [
      {
        id: 'prototipo', rotulo: 'Montar e testar', foto: foto('montar-testar'),
        tipos: { R: 1, I: 0.5 }, areas: { tecnologia: 1, engenharias: 1 },
        evidencia: 'Na oficina, você quis começar montando e testando o protótipo.',
        reacao: 'Mão na massa! Você gosta de ver a ideia sair do papel e de testar até dar certo.',
      },
      {
        id: 'pessoas', rotulo: 'Ouvir quem vai usar', foto: foto('ouvir'),
        tipos: { S: 1, I: 0.5 }, areas: { saude: 1, humanas: 1 },
        evidencia: 'Na oficina, você quis começar ouvindo quem vai usar o botão.',
        reacao: 'Boa escuta! Você começa pelas pessoas e só depois pensa na solução.',
      },
    ],
  },
  {
    id: 'laboratorio',
    sala: 'laboratorio',
    nomeSala: 'Laboratório',
    pergunta: 'Problema: o protótipo disparou sozinho de madrugada. O que você faz primeiro?',
    opcoes: [
      {
        id: 'd2-medir', rotulo: 'Medir o circuito', foto: foto('d2-medir'),
        tipos: { I: 1, R: 0.5 }, areas: { tecnologia: 1, engenharias: 1 },
        evidencia: 'No laboratório, você quis abrir e medir o circuito até achar a causa.',
        reacao: 'Abrir, medir e achar a causa. Olhar de quem investiga.',
      },
      {
        id: 'd2-grafico', rotulo: 'Analisar os registros', foto: foto('d2-grafico'),
        tipos: { C: 1, I: 0.5 }, areas: { tecnologia: 1, negocios: 0.5 },
        evidencia: 'No laboratório, você juntou os registros e fez um gráfico dos disparos.',
        reacao: 'Os números contam a história. Bem pensado.',
      },
      {
        id: 'd2-ligar', rotulo: 'Ligar pra Dona Cida', foto: foto('d2-ligar'),
        tipos: { S: 1 }, areas: { saude: 0.5, humanas: 1 },
        evidencia: 'No laboratório, sua primeira ideia foi ligar para a Dona Cida e entender aquela noite.',
        reacao: 'Antes da máquina, a pessoa. Faz todo sentido.',
      },
    ],
  },
  {
    id: 'atelie',
    sala: 'atelie',
    nomeSala: 'Ateliê',
    pergunta: 'O botão vai ficar no pescoço da Dona Cida. O que não pode faltar nele?',
    opcoes: [
      {
        id: 'd3-bonito', rotulo: 'Discreto e bonito', foto: foto('d3-bonito'),
        tipos: { A: 1 }, areas: { comunicacao: 1, engenharias: 0.5 },
        evidencia: 'No ateliê, você quis um botão discreto e bonito, que a Dona Cida tivesse vontade de usar todo dia.',
        reacao: 'Se é bonito, ela usa. Detalhe que muda tudo.',
      },
      {
        id: 'd3-resistente', rotulo: 'Aguentar queda e água', foto: foto('d3-resistente'),
        tipos: { R: 1 }, areas: { engenharias: 1, tecnologia: 0.5 },
        evidencia: 'No ateliê, você pensou no material: o botão precisa aguentar queda e água.',
        reacao: 'Tem que funcionar no banho e no tombo. Pé no chão.',
      },
      {
        id: 'd3-tremula', rotulo: 'Ser fácil de apertar', foto: foto('d3-tremula'),
        tipos: { S: 1, I: 0.5 }, areas: { saude: 1 },
        evidencia: 'No ateliê, você pensou na mão trêmula da Dona Cida na hora de apertar.',
        reacao: 'Pensou em quem vai apertar. Isso é cuidado.',
      },
    ],
  },
  {
    id: 'auditorio',
    sala: 'auditorio',
    nomeSala: 'Auditório',
    pergunta: 'Pra chegar em mais casas, o projeto precisa de dinheiro. Qual é o seu papel?',
    opcoes: [
      {
        id: 'd4-parcerias', rotulo: 'Fechar parcerias', foto: foto('d4-parcerias'),
        tipos: { E: 1 }, areas: { negocios: 1 },
        evidencia: 'No auditório, você quis apresentar a ideia e fechar parcerias com o comércio do bairro.',
        reacao: 'Convencer gente a apostar junto. Isso é liderança.',
      },
      {
        id: 'd4-orcamento', rotulo: 'Montar o orçamento', foto: foto('d4-orcamento'),
        tipos: { C: 1 }, areas: { negocios: 1 },
        evidencia: 'No auditório, você foi calcular o custo e montar o orçamento.',
        reacao: 'Sem conta fechada, nada sai do papel. Boa.',
      },
      {
        id: 'd4-video', rotulo: 'Gravar um vídeo', foto: foto('d4-video'),
        tipos: { A: 1, E: 0.5 }, areas: { comunicacao: 1 },
        evidencia: 'No auditório, você quis contar a história da Dona Cida num vídeo.',
        reacao: 'Uma boa história abre portas. Vai emocionar.',
      },
    ],
  },
  {
    id: 'biblioteca',
    sala: 'biblioteca',
    nomeSala: 'Biblioteca',
    pergunta: 'Um vizinho perguntou: e se o botão gravar áudio sem a pessoa saber? E agora?',
    opcoes: [
      {
        id: 'd5-lei', rotulo: 'Estudar a lei', foto: foto('d5-lei'),
        tipos: { I: 1, E: 0.5 }, areas: { direito: 1 },
        evidencia: 'Na biblioteca, você foi ver o que a lei diz sobre dados e privacidade.',
        reacao: 'Saber o que pode e o que não pode. Isso protege todo mundo.',
      },
      {
        id: 'd5-post', rotulo: 'Explicar pro bairro', foto: foto('d5-post'),
        tipos: { A: 1, S: 0.5 }, areas: { comunicacao: 1 },
        evidencia: 'Na biblioteca, você quis explicar para o bairro, de um jeito simples, o que o botão grava e o que não grava.',
        reacao: 'Explicar fácil é difícil. E você topou.',
      },
      {
        id: 'd5-permissao', rotulo: 'Mudar o sistema', foto: foto('d5-permissao'),
        tipos: { R: 1, I: 0.5 }, areas: { tecnologia: 1 },
        evidencia: 'Na biblioteca, você quis mudar o sistema para só gravar com permissão.',
        reacao: 'Resolver no próprio sistema. Direto ao ponto.',
      },
    ],
  },
  {
    id: 'enfermaria',
    sala: 'enfermaria',
    nomeSala: 'Enfermaria',
    pergunta: 'O botão tocou! A Dona Cida caiu na cozinha e o SAMU já tá a caminho. Até eles chegarem, o que você faz?',
    opcoes: [
      {
        id: 'd6-cuidar', rotulo: 'Ficar com ela', foto: foto('d6-cuidar'),
        tipos: { S: 1, R: 0.5 }, areas: { saude: 1 },
        evidencia: 'Na emergência, você foi ver se a Dona Cida tinha se machucado e cuidou dela até a ajuda chegar.',
        reacao: 'Mão firme e calma na hora difícil. Isso conta muito.',
      },
      {
        id: 'd6-samu', rotulo: 'Preparar a chegada', foto: foto('d6-samu'),
        tipos: { C: 1 }, areas: { saude: 0.5, negocios: 0.5 },
        evidencia: 'Na emergência, você separou documentos e remédios e preparou tudo para o SAMU chegar.',
        reacao: 'Informação certa salva tempo. E tempo salva gente.',
      },
      {
        id: 'd6-causa', rotulo: 'Descobrir a causa', foto: foto('d6-causa'),
        tipos: { I: 1 }, areas: { saude: 1 },
        evidencia: 'Na emergência, você quis descobrir por que ela caiu: tapete, luz ou remédio.',
        reacao: 'Achar a causa pra não acontecer de novo. Olhar clínico.',
      },
    ],
  },
  {
    id: 'terraco',
    sala: 'terraco',
    nomeSala: 'Terraço',
    pergunta: 'Pra funcionar no bairro todo, o sinal precisa chegar longe. Por onde você vai?',
    opcoes: [
      {
        id: 'd7-antenas', rotulo: 'Planejar as antenas', foto: foto('d7-antenas'),
        tipos: { R: 1, I: 0.5 }, areas: { engenharias: 1 },
        evidencia: 'No terraço, você planejou onde instalar as antenas no mapa do bairro.',
        reacao: 'Mapa na mão e cabeça de engenharia. Gostei.',
      },
      {
        id: 'd7-app', rotulo: 'Programar o app', foto: foto('d7-app'),
        tipos: { I: 1, C: 0.5 }, areas: { tecnologia: 1 },
        evidencia: 'No terraço, você foi programar o aplicativo que recebe os chamados.',
        reacao: 'Código que vira ajuda de verdade. Bora.',
      },
      {
        id: 'd7-voluntarios', rotulo: 'Organizar os voluntários', foto: foto('d7-voluntarios'),
        tipos: { E: 1, C: 0.5 }, areas: { negocios: 1, humanas: 0.5 },
        evidencia: 'No terraço, você organizou a escala de voluntários que atendem os chamados.',
        reacao: 'Gente certa, na hora certa. Isso é gestão.',
      },
    ],
  },
  {
    id: 'sala-de-aula',
    sala: 'sala-de-aula',
    nomeSala: 'Sala de aula',
    pergunta: 'Agora o bairro precisa aprender a usar o botão. Como você ensina?',
    opcoes: [
      {
        id: 'd8-aula', rotulo: 'Dar a aula', foto: foto('d8-aula'),
        tipos: { S: 1 }, areas: { educacao: 1 },
        evidencia: 'Na sala de aula, você quis dar a aula, com paciência e exemplos.',
        reacao: 'Ensinar com paciência é um dom.',
      },
      {
        id: 'd8-manual', rotulo: 'Fazer um manual ilustrado', foto: foto('d8-manual'),
        tipos: { A: 1, C: 0.5 }, areas: { comunicacao: 1, educacao: 0.5 },
        evidencia: 'Na sala de aula, você criou um manual ilustrado.',
        reacao: 'Um bom desenho explica o que muita palavra complica.',
      },
      {
        id: 'd8-agentes', rotulo: 'Treinar os agentes de saúde', foto: foto('d8-agentes'),
        tipos: { E: 1, S: 0.5 }, areas: { saude: 0.5, educacao: 0.5, negocios: 0.5 },
        evidencia: 'Na sala de aula, você treinou os agentes de saúde para eles ensinarem o bairro.',
        reacao: 'Ensinar quem ensina. Pensamento de escala.',
      },
    ],
  },
  {
    id: 'janela',
    sala: 'janela',
    nomeSala: 'Terraço à noite',
    pergunta: 'Última: imagina uma terça-feira daqui a uns anos. Onde você quer estar? Pode escolher até duas.',
    titulo: 'Numa terça-feira daqui a uns anos, onde você quer estar?',
    escolhas: 2,
    opcoes: [
      { id: 'd9-laboratorio', rotulo: 'Laboratório', foto: foto('d9-laboratorio'), tipos: { I: 0.5, R: 0.25 }, areas: { saude: 1, tecnologia: 0.5 }, evidencia: 'Você se imaginou num laboratório.', reacao: '' },
      { id: 'd9-clinica', rotulo: 'Clínica ou hospital', foto: foto('d9-clinica'), tipos: { S: 0.5, I: 0.25 }, areas: { saude: 2 }, evidencia: 'Você se imaginou numa clínica ou num hospital.', reacao: '' },
      { id: 'd9-empresa', rotulo: 'Empresa', foto: foto('d9-empresa'), tipos: { E: 0.5, C: 0.25 }, areas: { negocios: 2 }, evidencia: 'Você se imaginou numa empresa.', reacao: '' },
      { id: 'd9-estudio', rotulo: 'Estúdio criativo', foto: foto('d9-estudio'), tipos: { A: 0.5 }, areas: { comunicacao: 2 }, evidencia: 'Você se imaginou num estúdio criativo.', reacao: '' },
      { id: 'd9-sala-de-aula', rotulo: 'Sala de aula', foto: foto('d9-sala-de-aula'), tipos: { S: 0.5 }, areas: { educacao: 2 }, evidencia: 'Você se imaginou numa sala de aula.', reacao: '' },
      { id: 'd9-obra', rotulo: 'Obra ou indústria', foto: foto('d9-obra'), tipos: { R: 0.5 }, areas: { engenharias: 2 }, evidencia: 'Você se imaginou numa obra ou numa indústria.', reacao: '' },
      { id: 'd9-tribunal', rotulo: 'Escritório de advocacia', foto: foto('d9-tribunal'), tipos: { E: 0.25, I: 0.25 }, areas: { direito: 2 }, evidencia: 'Você se imaginou num escritório de advocacia.', reacao: '' },
      { id: 'd9-social', rotulo: 'Projeto social', foto: foto('d9-social'), tipos: { S: 0.5, E: 0.25 }, areas: { humanas: 2 }, evidencia: 'Você se imaginou num projeto social.', reacao: '' },
      { id: 'd9-tecnologia', rotulo: 'Time de tecnologia', foto: foto('d9-tecnologia'), tipos: { I: 0.5, C: 0.25 }, areas: { tecnologia: 2 }, evidencia: 'Você se imaginou num time de tecnologia.', reacao: '' },
    ],
  },
]

/** A pergunta final tem uma reação só, para qualquer combinação. */
export const REACAO_FINAL = 'Anotado. O prédio acendeu inteiro, e cada luz foi uma escolha sua.'
