"""Prepara a arte da abertura da HQ para o jogo (public/jogo/abertura).

Os quadros vão inteiros, sem retoque (só convertidos para WebP):
  public/jogo/abertura/<personagem>/{close,chegada,puxador,escada,oficina}.webp
  public/jogo/abertura/comum/{prototipo,escuta}.webp   (insertos sem personagem)
A piscada de cada personagem vira dois recortes pequenos da região dos olhos do close, com a
borda esfumada embutida no alfa (olhos-meio.webp, olhos-fechado.webp), posicionados pelo código.

Um personagem só entra no jogo quando todos os seus quadros existem; os que faltam ficam de fora
(o jogo mostra "em produção" para ele).

Uso: python scripts/preparar-arte-abertura.py
"""
import json
import os
import shutil

import numpy as np
from PIL import Image, ImageFilter

RAIZ = os.path.join(os.path.dirname(__file__), '..')
REF = os.path.join(RAIZ, 'docs', 'pesquisa', 'referencias-rota')
SAIDA = os.path.join(RAIZ, 'public', 'jogo', 'abertura')
QUALIDADE = 84
PLANOS = ['close', 'chegada', 'puxador', 'escada', 'oficina']

ABERTURA = 'abertura/quadros'
FONTES = {
    'lia': {
        'close': f'{ABERTURA}/00-lia-close.png',
        'chegada': f'{ABERTURA}/abandonado/01-chegada.png',
        'puxador': f'{ABERTURA}/abandonado/02-puxador.png',
        'escada': f'{ABERTURA}/abandonado/03-escada.png',
        'oficina': f'{ABERTURA}/abandonado/04-oficina.png',
        'olhos': ('personagens/lia/boca', 'olhos-meio.png', 'olhos-fechados.png'),
    },
    **{
        p: {
            'close': f'{ABERTURA}/{p}/00-close.png',
            'chegada': f'{ABERTURA}/{p}/01-chegada.png',
            'puxador': f'{ABERTURA}/{p}/02-puxador.png',
            'escada': f'{ABERTURA}/{p}/03-escada.png',
            'oficina': f'{ABERTURA}/{p}/04-oficina.png',
            'olhos': (f'{ABERTURA}/{p}', 'olhos-meio.png', 'olhos-fechados.png'),
        }
        for p in ('caio', 'victor')
    },
}
COMUNS = {
    'prototipo': f'{ABERTURA}/abandonado/05-prototipo-aceso.png',
    'escuta': f'{ABERTURA}/abandonado/06-escuta.png',
}


def ref(c):
    return os.path.join(REF, c)


def webp(src, destino):
    im = Image.open(src).convert('RGB')
    im.save(destino, 'WEBP', quality=QUALIDADE, method=6)
    return {'w': im.width, 'h': im.height}


def recorte_esfumado(im, cx, cy, rx, ry, folga=1.18):
    """Recorta a elipse (cx, cy, rx, ry) com folga e põe borda suave no alfa."""
    x0, y0 = max(0, int(cx - rx * folga)), max(0, int(cy - ry * folga))
    x1, y1 = min(im.width, int(cx + rx * folga)), min(im.height, int(cy + ry * folga))
    pedaco = im.crop((x0, y0, x1, y1)).convert('RGBA')
    yy, xx = np.mgrid[y0:y1, x0:x1]
    d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    a = np.clip((1.0 - d) / 0.28, 0, 1)  # 1 até 72% do raio, some na borda da elipse
    a = a * a * (3 - 2 * a)
    pedaco.putalpha(Image.fromarray((a * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)))
    return pedaco, {'x': x0, 'y': y0, 'w': x1 - x0, 'h': y1 - y0}


def piscada(p, pasta, meio, fechado, base):
    regioes = os.path.join(ref(pasta), 'regioes.json')
    if not (os.path.exists(regioes) and os.path.exists(os.path.join(ref(pasta), meio)) and os.path.exists(os.path.join(ref(pasta), fechado))):
        return None
    o = json.load(open(regioes, encoding='utf-8'))['olhos']
    saida = {'base': base, 'src': {}}
    for nome, arq in (('meio', meio), ('fechado', fechado)):
        im = Image.open(os.path.join(ref(pasta), arq))
        if (im.width, im.height) != (base['w'], base['h']):
            print(f'  {p}: {arq} {im.size} difere do close; piscada ignorada')
            return None
        pedaco, r = recorte_esfumado(im, o['cx'], o['cy'], o['rx'], o['ry'])
        pedaco.save(os.path.join(SAIDA, p, f'olhos-{nome}.webp'), 'WEBP', quality=90, method=6)
        saida['regiao'] = r
        saida['src'][nome] = f'/jogo/abertura/{p}/olhos-{nome}.webp'
    return saida


# ───────────── jornada pelo prédio ─────────────
# Fonte: docs/pesquisa/referencias-rota/predio/salas/<sala>/{abandonada,acesa}.png + objetos.json
#        docs/pesquisa/referencias-rota/predio/mapa/{mapa.png, mapa.json}
#        docs/pesquisa/referencias-rota/predio/final/{terraco-noite,predio-aceso}.png
# Sala sem arte ainda: usa a oficina como provisória (o jogo roda, marcado como provisório).
SALAS = ['laboratorio', 'atelie', 'auditorio', 'biblioteca', 'enfermaria', 'terraco', 'sala-de-aula']
PROVISORIA = f'{ABERTURA}/abandonado/04-oficina.png'
PROVISORIA_BASE = 'abertura/predio/oficina-abandonada.png'


def preparar_salas():
    os.makedirs(os.path.join(SAIDA, 'salas'), exist_ok=True)
    saida = {}
    for sala in SALAS:
        pasta = f'predio/salas/{sala}'
        abandonada = ref(f'{pasta}/abandonada.png')
        acesa = ref(f'{pasta}/acesa.png')
        pronta = os.path.exists(abandonada) and os.path.exists(acesa)
        a = webp(abandonada if pronta else ref(PROVISORIA_BASE), os.path.join(SAIDA, 'salas', f'{sala}-abandonada.webp'))
        b = webp(acesa if pronta else ref(PROVISORIA), os.path.join(SAIDA, 'salas', f'{sala}-acesa.webp'))
        objetos_p = ref(f'{pasta}/objetos.json')
        objetos = json.load(open(objetos_p, encoding='utf-8')) if pronta and os.path.exists(objetos_p) else {}
        saida[sala] = {'abandonada': a, 'acesa': b, 'objetos': objetos, 'provisoria': not pronta}
        print(f'sala {sala}: {"ok" if pronta else "provisória"}{"" if objetos or not pronta else " (sem objetos.json)"}')
    extras = {}
    for nome, c, reserva in [('mapa', 'predio/mapa/mapa.png', 'abertura/predio/fachada-abandonada.png'),
                             ('mapa-aceso', 'predio/mapa/mapa-aceso.png', 'abertura/predio/fachada-abandonada.png'),
                             ('terraco-noite', 'predio/final/terraco-noite.png', 'abertura/predio/fachada-abandonada.png'),
                             ('predio-aceso', 'predio/final/predio-aceso.png', 'abertura/predio/fachada-abandonada.png')]:
        pronta = os.path.exists(ref(c))
        extras[nome] = {**webp(ref(c) if pronta else ref(reserva), os.path.join(SAIDA, 'salas', f'{nome}.webp')), 'provisoria': not pronta}
        print(f'{nome}: {"ok" if pronta else "provisório"}')
    mapa_json = ref('predio/mapa/mapa.json')
    extras['mapa']['salas'] = json.load(open(mapa_json, encoding='utf-8')) if os.path.exists(mapa_json) else {}
    return {'salas': saida, **extras}


if __name__ == '__main__':
    # recomeça do zero: nada de arquivo velho servido por engano
    if os.path.isdir(SAIDA):
        shutil.rmtree(SAIDA)
    os.makedirs(os.path.join(SAIDA, 'comum'))

    comuns = {nome: webp(ref(c), os.path.join(SAIDA, 'comum', f'{nome}.webp')) for nome, c in COMUNS.items()}
    print('comuns:', ', '.join(comuns))

    personagens = {}
    for p, fontes in FONTES.items():
        faltando = [k for k in PLANOS if not os.path.exists(ref(fontes[k]))]
        if faltando:
            print(f'{p}: fora (faltam {", ".join(faltando)})')
            continue
        os.makedirs(os.path.join(SAIDA, p))
        planos = {k: webp(ref(fontes[k]), os.path.join(SAIDA, p, f'{k}.webp')) for k in PLANOS}
        olhos = piscada(p, *fontes['olhos'], planos['close'])
        personagens[p] = {'planos': planos, 'piscada': olhos}
        kb = sum(os.path.getsize(os.path.join(SAIDA, p, f)) for f in os.listdir(os.path.join(SAIDA, p))) // 1024
        print(f'{p}: ok, {kb} KB{"" if olhos else " (sem piscada)"}')

    salas = preparar_salas()

    with open(os.path.join(RAIZ, 'src', 'jogo', 'abertura', 'arte.gerada.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'personagens': personagens, 'comuns': comuns, 'salas': salas}, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('ok')
