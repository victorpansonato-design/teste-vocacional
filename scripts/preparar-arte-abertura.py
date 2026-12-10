"""Prepara a arte da abertura da HQ para o jogo (public/jogo/abertura).

Os quadros vão inteiros, sem retoque (só convertidos para WebP). Bocas e piscadas da Lia viram
recortes pequenos da região do rosto, com a borda esfumada embutida no canal alfa, posicionados
pelo código sobre o close (src/jogo/abertura/BocaLia.tsx).

Uso: python scripts/preparar-arte-abertura.py
Fonte: docs/pesquisa/referencias-rota (prefere as versões abandonadas, se existirem).
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

RAIZ = os.path.join(os.path.dirname(__file__), '..')
REF = os.path.join(RAIZ, 'docs', 'pesquisa', 'referencias-rota')
SAIDA = os.path.join(RAIZ, 'public', 'jogo', 'abertura')
QUALIDADE = 84


def primeiro(*caminhos):
    for c in caminhos:
        p = os.path.join(REF, c)
        if os.path.exists(p):
            return p
    return None


QUADROS = {
    'close': ['abertura/quadros/00-lia-close.png'],
    'chegada': ['abertura/quadros/abandonado/01-chegada.png', 'abertura/quadros/01-chegada.png'],
    'puxador': ['abertura/quadros/abandonado/02-puxador.png', 'abertura/quadros/02-puxador.png'],
    'escada': ['abertura/quadros/abandonado/03-escada.png', 'abertura/quadros/03-escada.png'],
    'oficina': ['abertura/quadros/abandonado/04-oficina.png', 'abertura/quadros/04-primeira-decisao.png'],
    'prototipo': ['abertura/quadros/abandonado/05-prototipo-aceso.png', 'abertura/detalhes/prototipo.png'],
    'escuta': ['abertura/quadros/abandonado/06-escuta.png', 'abertura/detalhes/escuta.png'],
}


def salvar_quadros():
    info = {}
    for nome, opcoes in QUADROS.items():
        src = primeiro(*opcoes)
        if not src:
            print('faltou', nome)
            continue
        im = Image.open(src).convert('RGB')
        destino = os.path.join(SAIDA, f'{nome}.webp')
        im.save(destino, 'WEBP', quality=QUALIDADE, method=6)
        provisorio = 'abandonado' not in src and nome not in ('close',)
        info[nome] = {'w': im.width, 'h': im.height, 'fonte': os.path.relpath(src, RAIZ).replace('\\', '/'), 'provisorio': provisorio}
        print(f'{nome}: {im.width}x{im.height} {os.path.getsize(destino) // 1024} KB  <- {info[nome]["fonte"]}')
    return info


def recorte_esfumado(im, cx, cy, rx, ry, folga=1.25):
    """Recorta a elipse (cx, cy, rx, ry) com folga e põe borda suave no alfa."""
    x0, y0 = int(cx - rx * folga), int(cy - ry * folga)
    x1, y1 = int(cx + rx * folga), int(cy + ry * folga)
    x0, y0 = max(0, x0), max(0, y0)
    x1, y1 = min(im.width, x1), min(im.height, y1)
    pedaco = im.crop((x0, y0, x1, y1)).convert('RGBA')
    yy, xx = np.mgrid[y0:y1, x0:x1]
    d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    # 1 dentro de 0,72 do raio, cai até 0 na borda da elipse (degradê suave)
    a = np.clip((1.0 - d) / 0.28, 0, 1)
    a = a * a * (3 - 2 * a)
    alfa = Image.fromarray((a * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))
    pedaco.putalpha(alfa)
    return pedaco, {'x': x0, 'y': y0, 'w': x1 - x0, 'h': y1 - y0}


def salvar_boca():
    pasta = os.path.join(REF, 'personagens', 'lia', 'boca')
    regioes_p = os.path.join(pasta, 'regioes.json')
    if not os.path.exists(regioes_p):
        print('bocas: ainda sem regioes.json (aguardando a arte)')
        return None
    regioes = json.load(open(regioes_p, encoding='utf-8'))
    base = Image.open(os.path.join(REF, 'abertura', 'quadros', '00-lia-close.png'))
    os.makedirs(os.path.join(SAIDA, 'lia'), exist_ok=True)
    saida = {'base': {'w': base.width, 'h': base.height}, 'formas': {}, 'piscar': {}}
    b = regioes['boca']
    o = regioes['olhos']
    for forma in ['fechada', 'a', 'e', 'o', 'f', 'meia']:
        im = Image.open(os.path.join(pasta, f'boca-{forma}.png'))
        if im.size != base.size:
            print(f'boca-{forma}: tamanho {im.size} != base {base.size}')
            sys.exit(1)
        pedaco, r = recorte_esfumado(im, b['cx'], b['cy'], b['rx'], b['ry'])
        pedaco.save(os.path.join(SAIDA, 'lia', f'boca-{forma}.webp'), 'WEBP', quality=90, method=6)
        saida['boca'] = r
        saida['formas'][forma] = f'/jogo/abertura/lia/boca-{forma}.webp'
    for nome, arq in [('meio', 'olhos-meio.png'), ('fechado', 'olhos-fechados.png')]:
        im = Image.open(os.path.join(pasta, arq))
        pedaco, r = recorte_esfumado(im, o['cx'], o['cy'], o['rx'], o['ry'], folga=1.18)
        pedaco.save(os.path.join(SAIDA, 'lia', f'olhos-{nome}.webp'), 'WEBP', quality=90, method=6)
        saida['olhos'] = r
        saida['piscar'][nome] = f'/jogo/abertura/lia/olhos-{nome}.webp'
    print('bocas:', json.dumps({k: saida[k] for k in ('boca', 'olhos')}))
    return saida


if __name__ == '__main__':
    os.makedirs(SAIDA, exist_ok=True)
    quadros = salvar_quadros()
    boca = salvar_boca()
    # o código importa este JSON (tamanhos e recortes); as imagens ficam em public/jogo/abertura
    with open(os.path.join(RAIZ, 'src', 'jogo', 'abertura', 'arte.gerada.json'), 'w', encoding='utf-8') as f:
        json.dump({'quadros': quadros, 'boca': boca}, f, ensure_ascii=False, indent=1)
    print('ok')
