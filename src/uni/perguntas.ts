/**
 * As perguntas do teste rápido (Uni por um dia): só imagens reais, sem história.
 *
 * Mesmo formato, mesma escala de pesos e mesmo diagnóstico do jogo (src/jogo/teste/decisoes.ts): tipo
 * principal 1, secundário 0,5. Muda o jeito de perguntar. As frases seguem as regras do roteiro: curtas,
 * faladas e sem gênero para quem responde. Nenhuma opção parece a "certa".
 *
 * Fotos: scripts/baixar-fotos-uni.py (créditos em public/jogo/uni/creditos.json).
 */
import type { Area, Decisao, Opcao, Tipo } from '@/jogo/teste/decisoes'

/** Como os quadros se arrumam: 2 colunas (4, 6 ou 8 fotos) ou 4 faixas deitadas. */
export type Pergunta = Omit<Decisao, 'sala'> & { titulo: string; faixas?: boolean }

const o = (
  id: string, rotulo: string,
  tipos: Partial<Record<Tipo, number>>, areas: Partial<Record<Area, number>>,
  evidencia: string,
): Opcao => ({ id, rotulo, foto: `/jogo/uni/${id}.webp`, tipos, areas, evidencia, reacao: '' })

const p = (id: string, nomeSala: string, titulo: string, opcoes: Opcao[], extra: Partial<Pergunta> = {}): Pergunta =>
  ({ id, nomeSala, titulo, pergunta: titulo, opcoes, ...extra })

export const PERGUNTAS: Pergunta[] = [
  p('q1', 'A sua cara', 'Qual imagem mais tem a sua cara?', [
    o('q1-construir', 'Construir', { R: 1 }, { engenharias: 1 }, 'Você se viu na imagem de quem constrói.'),
    o('q1-descobrir', 'Descobrir', { I: 1 }, { saude: 0.5, tecnologia: 0.5 }, 'Você se viu na imagem de quem pesquisa e descobre.'),
    o('q1-criar', 'Criar', { A: 1 }, { comunicacao: 1 }, 'Você se viu na imagem de quem cria.'),
    o('q1-cuidar', 'Cuidar', { S: 1 }, { saude: 1 }, 'Você se viu na imagem de quem cuida de alguém.'),
    o('q1-liderar', 'Liderar', { E: 1 }, { negocios: 1 }, 'Você se viu na imagem de quem lidera uma equipe.'),
    o('q1-organizar', 'Organizar', { C: 1 }, { negocios: 0.5, tecnologia: 0.5 }, 'Você se viu na imagem de quem organiza tudo.'),
  ]),
  p('q2', 'Sábado livre', 'Sábado livre. O que te chama mais?', [
    o('q2-robo', 'Montar um robô', { R: 1, I: 0.5 }, { engenharias: 1, tecnologia: 0.5 }, 'Num sábado livre, você montaria um robô.'),
    o('q2-video', 'Gravar um vídeo', { A: 1 }, { comunicacao: 1 }, 'Num sábado livre, você gravaria um vídeo.'),
    o('q2-social', 'Ajudar num mutirão', { S: 1, E: 0.5 }, { humanas: 1 }, 'Num sábado livre, você ajudaria num mutirão.'),
    o('q2-app', 'Criar um app', { I: 1, C: 0.5 }, { tecnologia: 1 }, 'Num sábado livre, você criaria um aplicativo.'),
  ]),
  p('q3', 'Trabalho em grupo', 'Trabalho em grupo. Qual é a sua parte?', [
    o('q3-apresentar', 'Apresentar', { E: 1, S: 0.5 }, { negocios: 0.5, direito: 0.5, educacao: 0.5 }, 'No trabalho em grupo, você fica com a apresentação.'),
    o('q3-pesquisar', 'Pesquisar a fundo', { I: 1 }, { humanas: 0.5, direito: 0.5, saude: 0.5 }, 'No trabalho em grupo, você fica com a pesquisa.'),
    o('q3-visual', 'Cuidar do visual', { A: 1 }, { comunicacao: 1 }, 'No trabalho em grupo, você cuida do visual.'),
    o('q3-organizar', 'Dividir as tarefas', { C: 1 }, { negocios: 1 }, 'No trabalho em grupo, você divide as tarefas e cuida do prazo.'),
  ], { faixas: true }),
  p('q4', 'A sua mesa', 'Qual dessas mesas podia ser a sua?', [
    o('q4-eletronica', 'A dos circuitos', { R: 1, I: 0.5 }, { engenharias: 1, tecnologia: 0.5 }, 'A mesa que podia ser sua é a dos circuitos.'),
    o('q4-arte', 'A das tintas', { A: 1 }, { comunicacao: 1 }, 'A mesa que podia ser sua é a das tintas.'),
    o('q4-leis', 'A das leis', { I: 0.5, E: 1 }, { direito: 1 }, 'A mesa que podia ser sua é a das leis.'),
    o('q4-numeros', 'A dos gráficos', { C: 1, I: 0.5 }, { negocios: 1, tecnologia: 0.5 }, 'A mesa que podia ser sua é a dos gráficos.'),
  ]),
  p('q5', 'Hora de ajudar', 'Alguém precisa de ajuda. O que você faz?', [
    o('q5-cuidar', 'Cuido na prática', { S: 1, R: 0.5 }, { saude: 1 }, 'Quando alguém precisa de ajuda, você cuida na prática.'),
    o('q5-ouvir', 'Paro e escuto', { S: 1 }, { humanas: 1 }, 'Quando alguém precisa de ajuda, você para e escuta.'),
    o('q5-causa', 'Procuro a causa', { I: 1 }, { saude: 1 }, 'Quando alguém precisa de ajuda, você procura a causa.'),
    o('q5-direitos', 'Compro a briga', { E: 1, I: 0.5 }, { direito: 1 }, 'Quando alguém precisa de ajuda, você compra a briga e defende os direitos da pessoa.'),
  ]),
  p('q6', 'Um problema real', 'Qual problema você toparia resolver?', [
    o('q6-energia', 'Falta de energia limpa', { R: 1, I: 0.5 }, { engenharias: 1 }, 'O problema que você toparia resolver é a falta de energia limpa.'),
    o('q6-golpes', 'Golpes na internet', { I: 1, C: 0.5 }, { tecnologia: 1 }, 'O problema que você toparia resolver são os golpes na internet.'),
    o('q6-criancas', 'Crianças sem apoio na escola', { S: 1 }, { educacao: 1 }, 'O problema que você toparia resolver é a falta de apoio às crianças na escola.'),
    o('q6-negocio', 'Um negócio quase fechando', { E: 1, C: 0.5 }, { negocios: 1 }, 'O problema que você toparia resolver é o de um negócio quase fechando.'),
  ], { faixas: true }),
  p('q7', 'Na sua mão', 'O que combina mais com a sua mão?', [
    o('q7-estetoscopio', 'Estetoscópio', { S: 1, I: 0.5 }, { saude: 1 }, 'O que combina com a sua mão é um estetoscópio.'),
    o('q7-teclado', 'Teclado', { I: 1, C: 0.5 }, { tecnologia: 1 }, 'O que combina com a sua mão é um teclado cheio de código.'),
    o('q7-camera', 'Câmera', { A: 1 }, { comunicacao: 1 }, 'O que combina com a sua mão é uma câmera.'),
    o('q7-furadeira', 'Furadeira', { R: 1 }, { engenharias: 1 }, 'O que combina com a sua mão é uma furadeira.'),
    o('q7-calculadora', 'Calculadora', { C: 1 }, { negocios: 1 }, 'O que combina com a sua mão é uma calculadora.'),
    o('q7-microfone', 'Microfone', { E: 1, A: 0.5 }, { negocios: 0.5, comunicacao: 0.5, direito: 0.5 }, 'O que combina com a sua mão é um microfone.'),
  ]),
  p('q8', 'O melhor elogio', 'Qual elogio você mais queria ouvir?', [
    o('q8-explica', '“Você explica muito bem”', { S: 1 }, { educacao: 1 }, 'O elogio que você mais queria ouvir é “você explica muito bem”.'),
    o('q8-criativa', '“Que ideia criativa!”', { A: 1 }, { comunicacao: 1 }, 'O elogio que você mais queria ouvir é “que ideia criativa”.'),
    o('q8-ordem', '“Com você, tudo funciona”', { C: 1, R: 0.5 }, { negocios: 0.5, engenharias: 0.5 }, 'O elogio que você mais queria ouvir é “com você, tudo funciona”.'),
    o('q8-aconteceu', '“Você fez acontecer”', { E: 1 }, { negocios: 1 }, 'O elogio que você mais queria ouvir é “você fez acontecer”.'),
  ]),
  p('q9', 'Todo dia', 'Com o que você quer trabalhar todo dia?', [
    o('q9-gente', 'Gente', { S: 1, E: 0.5 }, { humanas: 0.5, educacao: 0.5, saude: 0.5 }, 'Você quer trabalhar todo dia com gente.'),
    o('q9-ideias', 'Ideias', { A: 1 }, { comunicacao: 1 }, 'Você quer trabalhar todo dia com ideias.'),
    o('q9-dados', 'Dados', { C: 1, I: 0.5 }, { tecnologia: 1, negocios: 0.5 }, 'Você quer trabalhar todo dia com dados.'),
    o('q9-maquinas', 'Máquinas', { R: 1 }, { engenharias: 1, tecnologia: 0.5 }, 'Você quer trabalhar todo dia com máquinas.'),
    o('q9-animais', 'Animais', { I: 1, R: 0.5 }, { saude: 1 }, 'Você quer trabalhar todo dia com animais.'),
    o('q9-livros', 'Livros', { I: 1, A: 0.5 }, { humanas: 1, educacao: 0.5, direito: 0.5 }, 'Você quer trabalhar todo dia com livros.'),
  ]),
  p('q10', 'O seu lugar', 'Em qual lugar você fica à vontade?', [
    o('q10-laboratorio', 'Laboratório', { I: 1 }, { saude: 1 }, 'O lugar em que você fica à vontade é um laboratório.'),
    o('q10-oficina', 'Oficina', { R: 1 }, { engenharias: 1 }, 'O lugar em que você fica à vontade é uma oficina.'),
    o('q10-palco', 'Palco', { A: 1, E: 0.5 }, { comunicacao: 1 }, 'O lugar em que você fica à vontade é um palco.'),
    o('q10-cozinha', 'Cozinha', { R: 1, A: 0.5 }, { negocios: 0.5, saude: 0.5 }, 'O lugar em que você fica à vontade é uma cozinha.'),
    o('q10-quadra', 'Quadra', { S: 1, R: 0.5 }, { saude: 0.5, educacao: 0.5 }, 'O lugar em que você fica à vontade é uma quadra.'),
    o('q10-escritorio', 'Escritório', { C: 1, E: 0.5 }, { negocios: 1 }, 'O lugar em que você fica à vontade é um escritório.'),
  ]),
  p('q11', 'Quando te procuram', 'Pra que as pessoas te procuram?', [
    o('q11-desabafar', 'Pra desabafar', { S: 1 }, { humanas: 1 }, 'As pessoas te procuram pra desabafar.'),
    o('q11-consertar', 'Pra consertar algo', { R: 1, I: 0.5 }, { engenharias: 0.5, tecnologia: 1 }, 'As pessoas te procuram pra consertar o que quebrou.'),
    o('q11-explicar', 'Pra explicar a matéria', { S: 1, I: 0.5 }, { educacao: 1 }, 'As pessoas te procuram pra explicar a matéria.'),
    o('q11-acordo', 'Pra resolver uma treta', { E: 1, S: 0.5 }, { direito: 1 }, 'As pessoas te procuram pra resolver uma treta.'),
  ]),
  p('q12', 'A sua série', 'Que tipo de série você maratona?', [
    o('q12-medica', 'Médica', { S: 1, I: 0.5 }, { saude: 1 }, 'O tipo de série que você maratona é a médica.'),
    o('q12-investigacao', 'Investigação', { E: 1, I: 0.5 }, { direito: 1 }, 'O tipo de série que você maratona é a de investigação.'),
    o('q12-futuro', 'Ficção científica', { I: 1 }, { tecnologia: 1 }, 'O tipo de série que você maratona é a de ficção científica.'),
    o('q12-historia', 'Histórica', { A: 1, I: 0.5 }, { humanas: 1, educacao: 0.5 }, 'O tipo de série que você maratona é a histórica.'),
  ]),
  p('q13', 'A missão de hoje', 'Qual missão você aceita hoje?', [
    o('q13-resgate', 'Resgatar alguém', { S: 1, R: 0.5 }, { saude: 1 }, 'A missão que você aceitou foi resgatar alguém.'),
    o('q13-ponte', 'Erguer uma ponte', { R: 1, I: 0.5 }, { engenharias: 1 }, 'A missão que você aceitou foi erguer uma ponte.'),
    o('q13-festival', 'Produzir um festival', { E: 1, A: 0.5 }, { comunicacao: 0.5, negocios: 0.5 }, 'A missão que você aceitou foi produzir um festival.'),
    o('q13-defesa', 'Defender um inocente', { E: 1, I: 0.5 }, { direito: 1 }, 'A missão que você aceitou foi defender um inocente.'),
  ], { faixas: true }),
  p('q14', 'Viagem com a turma', 'Viagem com a turma. O que fica com você?', [
    o('q14-roteiro', 'O roteiro', { C: 1 }, { negocios: 1 }, 'Na viagem com a turma, você cuida do roteiro.'),
    o('q14-fotos', 'As fotos', { A: 1 }, { comunicacao: 1 }, 'Na viagem com a turma, você cuida das fotos.'),
    o('q14-turma', 'Animar todo mundo', { S: 1, E: 0.5 }, { humanas: 0.5, educacao: 0.5 }, 'Na viagem com a turma, você anima todo mundo.'),
    o('q14-trilha', 'Achar a trilha', { R: 1, I: 0.5 }, { engenharias: 0.5, saude: 0.5 }, 'Na viagem com a turma, você acha a trilha.'),
  ]),
  p('q15', 'Daqui a uns anos', 'Daqui a uns anos, onde você quer estar?', [
    o('q15-saude', 'Hospital', { S: 0.5, I: 0.25 }, { saude: 2 }, 'Você se imaginou numa clínica ou num hospital.'),
    o('q15-tecnologia', 'Tecnologia', { I: 0.5, C: 0.25 }, { tecnologia: 2 }, 'Você se imaginou num time de tecnologia.'),
    o('q15-obra', 'Obra', { R: 0.5 }, { engenharias: 2 }, 'Você se imaginou numa obra ou numa indústria.'),
    o('q15-empresa', 'Empresa', { E: 0.5, C: 0.25 }, { negocios: 2 }, 'Você se imaginou numa empresa.'),
    o('q15-direito', 'Tribunal', { E: 0.25, I: 0.25 }, { direito: 2 }, 'Você se imaginou num tribunal.'),
    o('q15-estudio', 'Estúdio', { A: 0.5 }, { comunicacao: 2 }, 'Você se imaginou num estúdio criativo.'),
    o('q15-escola', 'Escola', { S: 0.5 }, { educacao: 2 }, 'Você se imaginou numa sala de aula.'),
    o('q15-social', 'Projeto social', { S: 0.5, E: 0.25 }, { humanas: 2 }, 'Você se imaginou num projeto social.'),
  ], { escolhas: 2 }),
]

/** Respostas prontas para os testes e para a prévia do resultado (/uni?final=lia&perfil=saude). */
export const PERFIS_UNI: Record<string, string[]> = {
  saude: ['q1-cuidar', 'q2-social', 'q3-pesquisar', 'q4-numeros', 'q5-cuidar', 'q6-criancas', 'q7-estetoscopio', 'q8-explica', 'q9-gente', 'q10-laboratorio', 'q11-desabafar', 'q12-medica', 'q13-resgate', 'q14-turma', 'q15-saude'],
  laboratorio: ['q1-descobrir', 'q2-app', 'q3-pesquisar', 'q4-eletronica', 'q5-causa', 'q6-energia', 'q7-estetoscopio', 'q8-ordem', 'q9-animais', 'q10-laboratorio', 'q11-explicar', 'q12-medica', 'q13-resgate', 'q14-trilha', 'q15-saude'],
  tecnologia: ['q1-descobrir', 'q2-app', 'q3-pesquisar', 'q4-numeros', 'q5-causa', 'q6-golpes', 'q7-teclado', 'q8-ordem', 'q9-dados', 'q10-laboratorio', 'q11-consertar', 'q12-futuro', 'q13-ponte', 'q14-roteiro', 'q15-tecnologia'],
  engenharias: ['q1-construir', 'q2-robo', 'q3-pesquisar', 'q4-eletronica', 'q5-causa', 'q6-energia', 'q7-furadeira', 'q8-ordem', 'q9-maquinas', 'q10-oficina', 'q11-consertar', 'q12-futuro', 'q13-ponte', 'q14-trilha', 'q15-obra'],
  comunicacao: ['q1-criar', 'q2-video', 'q3-visual', 'q4-arte', 'q5-ouvir', 'q6-negocio', 'q7-camera', 'q8-criativa', 'q9-ideias', 'q10-palco', 'q11-desabafar', 'q12-historia', 'q13-festival', 'q14-fotos', 'q15-estudio'],
  negocios: ['q1-liderar', 'q2-social', 'q3-organizar', 'q4-numeros', 'q5-ouvir', 'q6-negocio', 'q7-microfone', 'q8-aconteceu', 'q9-gente', 'q10-escritorio', 'q11-acordo', 'q12-investigacao', 'q13-festival', 'q14-roteiro', 'q15-empresa'],
  numeros: ['q1-organizar', 'q2-app', 'q3-organizar', 'q4-numeros', 'q5-causa', 'q6-negocio', 'q7-calculadora', 'q8-ordem', 'q9-dados', 'q10-escritorio', 'q11-consertar', 'q12-futuro', 'q13-festival', 'q14-roteiro', 'q15-empresa'],
  direito: ['q1-liderar', 'q2-social', 'q3-apresentar', 'q4-leis', 'q5-direitos', 'q6-criancas', 'q7-microfone', 'q8-aconteceu', 'q9-livros', 'q10-escritorio', 'q11-acordo', 'q12-investigacao', 'q13-defesa', 'q14-turma', 'q15-direito'],
  educacao: ['q1-cuidar', 'q2-video', 'q3-apresentar', 'q4-arte', 'q5-ouvir', 'q6-criancas', 'q7-camera', 'q8-explica', 'q9-gente', 'q10-quadra', 'q11-explicar', 'q12-historia', 'q13-resgate', 'q14-turma', 'q15-escola'],
  humanas: ['q1-cuidar', 'q2-social', 'q3-pesquisar', 'q4-leis', 'q5-ouvir', 'q6-criancas', 'q7-microfone', 'q8-explica', 'q9-livros', 'q10-palco', 'q11-desabafar', 'q12-historia', 'q13-defesa', 'q14-turma', 'q15-social'],
}
