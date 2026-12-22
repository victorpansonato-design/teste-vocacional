"""
Fotos reais do teste rápido (Uni por um dia), em alta resolução, da Pexels (licença livre).

    python scripts/baixar-fotos-uni.py            # baixa só o que falta
    python scripts/baixar-fotos-uni.py q1-criar   # refaz uma foto

Cada foto tem o id na Pexels, o formato do quadro em que aparece e o foco do recorte (0 a 1), para o
assunto continuar no centro. Sai em WebP em public/jogo/uni/, com os créditos em public/jogo/uni/creditos.json.
"""
import io
import json
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageOps

PASTA = Path(__file__).resolve().parent.parent / 'public' / 'jogo' / 'uni'
# tamanhos com folga para telas 3x: retrato (2 x 2), quadrado (2 x 3), faixa (4 linhas) e grade final (2 x 4)
FORMATOS = {'retrato': (900, 1300), 'quadrado': (960, 1000), 'faixa': (1320, 760), 'grade': (960, 760)}

# id: (foto na Pexels, formato, foco x, foco y, zoom, o que aparece)
FOTOS = {
    'q1-construir': (8487754, 'quadrado', .62, .4, 1, 'Engenheira sorri de capacete amarelo e colete laranja.'),
    'q1-descobrir': (5726804, 'quadrado', .52, .4, 1, 'Cientista observa uma amostra no microscópio, sobre fundo azul.'),
    'q1-criar': (7147737, 'quadrado', .5, .35, 1, 'Ilustradora desenha num tablet, de pé diante da mesa.'),
    'q1-cuidar': (7551667, 'quadrado', .36, .3, 1, 'Cuidadora apoia um senhor sentado na poltrona.'),
    'q1-liderar': (6914416, 'quadrado', .4, .4, 1, 'Mulher apresenta uma ideia para a equipe diante de um quadro-negro.'),
    'q1-organizar': (6804091, 'quadrado', .5, .4, 1, 'Pessoa organiza tarefas num quadro com notas coloridas.'),
    'q2-robo': (7869033, 'retrato', .5, .5, 1, 'Mãos ligam os fios de um robô vermelho.'),
    'q2-video': (3917681, 'retrato', .5, .4, 1, 'Cinegrafista sorri atrás da câmera de cinema num set.'),
    'q2-social': (5029923, 'retrato', .5, .7, 1, 'Grupo planta uma árvore num mutirão.'),
    'q2-app': (11780441, 'retrato', .5, .5, 1, 'Mão testa um aplicativo no celular sobre esboços de telas.'),
    'q3-apresentar': (9034773, 'faixa', .55, .45, 1, 'Mulher apresenta diante do grupo com um quadro de papel.'),
    'q3-pesquisar': (6549376, 'faixa', .6, .45, 1, 'Estudante procura um livro na estante da biblioteca.'),
    'q3-visual': (16313501, 'faixa', .5, .5, 1, 'Mãos desenham numa mesa digitalizadora ao lado da câmera.'),
    'q3-organizar': (7680088, 'faixa', .6, .5, 1, 'Mulher cola notas coloridas na parede para organizar tarefas.'),
    'q4-eletronica': (2136243, 'retrato', .5, .5, 1, 'Bancada de eletrônica com placa e multímetro.'),
    'q4-arte': (16220510, 'retrato', .5, .6, 1, 'Mesa de artista coberta de tintas e pincéis.'),
    'q4-leis': (5668882, 'retrato', .5, .5, 1, 'Mesa de madeira com balança da Justiça e martelo de juiz.'),
    'q4-numeros': (669613, 'retrato', .6, .5, 1, 'Mesa com notebook, caderno e folha de gráficos.'),
    'q5-cuidar': (20860621, 'retrato', .5, .5, 1, 'Fisioterapeuta apoia um paciente durante um exercício.'),
    'q5-ouvir': (7176321, 'retrato', .62, .5, 1, 'Psicóloga escuta com atenção durante uma conversa.'),
    'q5-causa': (4226138, 'retrato', .5, .5, 1, 'Médica aponta um detalhe numa radiografia.'),
    'q5-direitos': (7841452, 'retrato', .52, .5, 1, 'Advogado conversa com uma cliente à mesa.'),
    'q6-energia': (8853502, 'faixa', .4, .4, 1, 'Técnico de capacete instala painéis solares.'),
    'q6-golpes': (34258667, 'faixa', .5, .4, 1, 'Pessoa de capuz diante de telas com código.'),
    'q6-criancas': (8466772, 'faixa', .6, .5, 1, 'Professor ajuda uma menina com o livro na escola.'),
    'q6-negocio': (7518950, 'faixa', .5, .3, 1, 'Mulher discute um plano com notebook numa reunião.'),
    'q7-estetoscopio': (20100296, 'quadrado', .55, .5, 1, 'Mãos seguram um estetoscópio sobre o jaleco.'),
    'q7-teclado': (7988086, 'quadrado', .5, .55, 1, 'Mãos digitam código num notebook.'),
    'q7-camera': (12319287, 'quadrado', .45, .45, 1, 'Mão ajusta uma câmera profissional com lente grande.'),
    'q7-furadeira': (30413428, 'quadrado', .5, .5, 1, 'Furadeira sobre a bancada.'),
    'q7-calculadora': (33175669, 'quadrado', .6, .5, 1, 'Calculadora e gráfico impresso sobre a mesa.'),
    'q7-microfone': (34774346, 'quadrado', .75, .4, 1, 'Homem fala ao microfone para o público.'),
    'q8-explica': (7964018, 'retrato', .45, .55, 1, 'Estudantes explicam uma ideia no quadro branco.'),
    'q8-criativa': (33246818, 'retrato', .5, .45, 1, 'Artista pinta um mural amarelo no alto de uma escada.'),
    'q8-ordem': (4484077, 'retrato', .5, .5, 1, 'Pessoa com um tablet no corredor de um estoque organizado.'),
    'q8-aconteceu': (8145336, 'retrato', .55, .5, 1, 'Equipe comemora com as mãos juntas no alto.'),
    'q9-gente': (7983549, 'quadrado', .5, .4, 1, 'Professor jovem ensina duas pessoas idosas a usar o notebook.'),
    'q9-ideias': (5428673, 'quadrado', .5, .5, 1, 'Designer desenha num tablet com caneta.'),
    'q9-dados': (7109291, 'quadrado', .6, .5, 1, 'Pessoa analisa gráficos na tela de um notebook.'),
    'q9-maquinas': (36692505, 'quadrado', .5, .5, 1, 'Engenheira de capacete ao lado de um braço robótico laranja.'),
    'q9-animais': (6235235, 'quadrado', .5, 1, 1.45, 'Veterinário examina um cachorro.'),
    'q9-livros': (9572630, 'quadrado', .5, .5, 1, 'Dois estudantes conversam sobre um livro na biblioteca.'),
    'q10-laboratorio': (8325975, 'quadrado', .5, .45, 1, 'Cientista de óculos de proteção trabalha com tubos de ensaio coloridos.'),
    'q10-oficina': (40658647, 'quadrado', .4, .3, 1, 'Mecânico sorri apoiado no motor de um carro.'),
    'q10-palco': (8547680, 'quadrado', .5, .45, 1, 'Silhueta de cantora no palco com luzes laranja.'),
    'q10-cozinha': (36430091, 'quadrado', .4, .4, 1, 'Chef finaliza um prato na cozinha do restaurante.'),
    'q10-quadra': (6767216, 'quadrado', .55, .55, 1, 'Treinador com a bola de basquete orienta o time na quadra.'),
    'q10-escritorio': (4623334, 'quadrado', .45, .4, 1, 'Equipe trabalha com notebooks num escritório colorido.'),
    'q11-desabafar': (7395305, 'retrato', .5, .45, 1, 'Duas amigas conversam de perto.'),
    'q11-consertar': (7639370, 'retrato', .5, .5, 1, 'Mão conserta a placa de um notebook com uma chave.'),
    'q11-explicar': (8472987, 'retrato', .52, .4, 1, 'Professora explica a matéria para um estudante.'),
    'q11-acordo': (8111895, 'retrato', .5, .4, 1, 'Advogada e cliente apertam as mãos.'),
    'q12-medica': (30348333, 'retrato', .5, .6, 1, 'Equipe médica opera sob as luzes do centro cirúrgico.'),
    'q12-investigacao': (8369517, 'retrato', .5, .5, 1, 'Investigador diante de um mural de pistas.'),
    'q12-futuro': (4389742, 'retrato', .55, .5, 1, 'Pessoa de óculos de realidade virtual entre luzes neon.'),
    'q12-historia': (30282076, 'retrato', .45, .4, 1, 'Estátua de um faraó num museu.'),
    'q13-resgate': (6520084, 'faixa', .55, .6, 1, 'Socorristas levam uma maca até a ambulância.'),
    'q13-ponte': (11239430, 'faixa', .5, .6, 1, 'Ponte estaiada em construção com guindastes.'),
    'q13-festival': (167636, 'faixa', .5, .7, 1, 'Banda no palco com feixes de luz e plateia.'),
    'q13-defesa': (34817106, 'faixa', .5, .4, 1, 'Advogada defende um caso no tribunal.'),
    'q14-roteiro': (7368300, 'retrato', .5, .5, 1, 'Mãos marcam um mapa para planejar a viagem.'),
    'q14-fotos': (17837913, 'retrato', .62, .5, 1, 'Fotógrafo registra a cidade do alto de um terraço.'),
    'q14-turma': (708392, 'retrato', .5, .5, 1, 'Grupo de amigos ri junto no pôr do sol.'),
    'q14-trilha': (20446154, 'retrato', .72, .5, 1, 'Pessoa de mochila caminha entre montanhas.'),
    'q15-saude': (7108346, 'grade', .5, .5, 1, 'Médica mede a pressão de um paciente no consultório.'),
    'q15-tecnologia': (7988745, 'grade', .5, .5, 1, 'Dois desenvolvedores conversam diante de um monitor com código.'),
    'q15-obra': (8961146, 'grade', .5, .4, 1, 'Engenheira e engenheiro de capacete consultam uma planta.'),
    'q15-empresa': (7698712, 'grade', .5, .5, 1, 'Equipe reunida num escritório com notebooks.'),
    'q15-direito': (34817109, 'grade', .5, .4, 1, 'Advogadas à mesa numa sala de tribunal.'),
    'q15-estudio': (39190667, 'grade', .3, .4, 1, 'Fotógrafo trabalha num estúdio com luzes e equipe.'),
    'q15-escola': (8199166, 'grade', .5, .5, 1, 'Professor dá aula enquanto estudantes levantam a mão.'),
    'q15-social': (20859638, 'grade', .5, .4, 1, 'Mulher entrega pão numa refeição comunitária.'),
}


def baixar(nome):
    foto, formato, fx, fy, zoom, _ = FOTOS[nome]
    url = f'https://images.pexels.com/photos/{foto}/pexels-photo-{foto}.jpeg?auto=compress&cs=tinysrgb&w=2600'
    pedido = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(pedido, timeout=60) as r:
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(r.read()))).convert('RGB')
    w, h = FORMATOS[formato]
    corte = min(im.width / w, im.height / h) / zoom
    cw, ch = w * corte, h * corte
    x = min(max(im.width * fx - cw / 2, 0), im.width - cw)
    y = min(max(im.height * fy - ch / 2, 0), im.height - ch)
    im.crop((round(x), round(y), round(x + cw), round(y + ch))).resize((w, h), Image.LANCZOS).save(PASTA / f'{nome}.webp', quality=80, method=6)
    return nome, round(corte, 2)


if __name__ == '__main__':
    PASTA.mkdir(parents=True, exist_ok=True)
    pedidos = sys.argv[1:] or [n for n in FOTOS if not (PASTA / f'{n}.webp').exists()]
    with ThreadPoolExecutor(8) as fila:
        for nome, corte in fila.map(baixar, pedidos):
            print(nome, 'ok' if corte >= 1 else f'ATENÇÃO: ampliada {1 / corte:.2f}x')
    creditos = [
        {'id': n, 'file': f'/jogo/uni/{n}.webp', 'pexels_url': f'https://www.pexels.com/photo/{f[0]}/', 'license': 'Pexels License',
         'license_url': 'https://www.pexels.com/license/', 'descricao': f[5]}
        for n, f in FOTOS.items()
    ]
    (PASTA / 'creditos.json').write_text(json.dumps(creditos, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
