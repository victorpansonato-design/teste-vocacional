"""
Sons do teste rápido (/uni): instrumentos de verdade, montados na tonalidade da música de fundo (mi menor).

    python scripts/preparar-sons-uni.py [pasta-de-cache]

Baixa as gravações originais (todas de domínio público, podem ser redistribuídas), corta, afina, soma as
camadas, põe uma sala curta e salva em public/jogo/uni/som/, com as fontes em creditos.json.
Precisa de numpy, scipy e ffmpeg.
"""
import json
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from scipy.signal import butter, fftconvolve, resample_poly, sosfiltfilt

SR = 44100
SAIDA = Path(__file__).resolve().parent.parent / 'public' / 'jogo' / 'uni' / 'som'
CACHE = Path(sys.argv[1] if len(sys.argv) > 1 else Path(tempfile.gettempdir()) / 'sons-uni')
VSCO = 'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/'
BSB = 'https://bigsoundbank.com/UPLOAD/flac/'

P, H, W = 'Percussion/', 'Strings/Harp/', 'VSCO 1 Percussion/varWood/'
FONTES = {
    'bumbo-forte': P + 'BDrumNewhit_v7_rr1_Sum.wav', 'bumbo': P + 'BDrumNewhit_v6_rr2_Sum.wav',
    'bumbo-medio': P + 'BDrumNewhit_v4_rr1_Sum.wav', 'timpano': P + 'Timpani/Timpani2_Hit_v4_rr1_Sum.wav',
    'gongo': P + 'gongHit_f.wav', 'gongo-leve': P + 'gongHit_p.wav',
    'prato-cresce': P + 'susCymb1-cresc-Short_v1.wav', 'prato': P + 'cymbal-crash1_mf_rr1.wav',
    'tumba': P + 'Tumba-HitN_v3_rr1_Sum.wav', 'conga': P + 'Conga-HitN_v3_rr1_Sum.wav',
    'tronco-1': P + 'LogDrumLo_MedM_v3_rr1_Sum.wav', 'tronco-2': P + 'LogDrumLo_MedM_v3_rr2_Sum.wav',
    'sinos': P + 'BellTree_Stroke2_v1_Sum.wav',
    'madeira-1': W + 'wood_click_pp_1.wav', 'madeira-2': W + 'wood_click_pp_2.wav', 'madeira-3': W + 'wood_click_pp_3.wav',
    'marimba-B4': P + 'Marimba/Marimba_hit_Outrigger_B4_loud_01.wav', 'marimba-F5': P + 'Marimba/Marimba_hit_Outrigger_F5_loud_01.wav',
    'marimba-G4': P + 'Marimba/Marimba_hit_Outrigger_G4_loud_01.wav',
    'glock-C6': P + 'Glock/glock_medium_C6.wav', 'glock-G5': P + 'Glock/glock_medium_G5.wav',
    'harpa-E3': H + 'KSHarp_E3_mf.wav', 'harpa-B3': H + 'KSHarp_B3_mf.wav', 'harpa-D4': H + 'KSHarp_D4_mf.wav', 'harpa-A4': H + 'KSHarp_A4_mf.wav',
    'harpa-E5': H + 'KSHarp_E5_mf.wav', 'harpa-B5': H + 'KSHarp_B5_mf.wav',
    'ar-1': '1795.flac', 'ar-2': '1796.flac', 'ar-3': '1797.flac', 'ar-4': '1799.flac',
}
url_de = lambda f: BSB + f if f.endswith('.flac') else VSCO + urllib.parse.quote(f)


def baixar(nome):
    destino = CACHE / (nome + Path(FONTES[nome]).suffix)
    if not destino.exists():
        pedido = urllib.request.Request(url_de(FONTES[nome]), headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(pedido, timeout=60) as r:
            destino.write_bytes(r.read())
    bruto = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(destino), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                           capture_output=True, stdin=subprocess.DEVNULL, check=True).stdout
    x = np.frombuffer(bruto, '<f4').reshape(-1, 2).astype(float)
    e = np.abs(x).max(1)
    if not nome.startswith(('ar-', 'prato-cresce')):  # ataque logo no começo
        x = x[max(int(np.argmax(e > e.max() * .06)) - 40, 0):]
    return nome, x / np.abs(x).max()


def altura(x):
    """Frequência fundamental de uma nota (autocorrelação do trecho depois do ataque)."""
    m = x[2000:2000 + 16384].mean(1)
    ac = np.fft.irfft(np.abs(np.fft.rfft(m * np.hanning(len(m)), 65536)) ** 2)
    a, b = int(SR / 2600), int(SR / 120)
    picos = [k for k in range(a, b) if ac[k] > ac[k - 1] and ac[k] >= ac[k + 1] and ac[k] > .8 * ac[a:b].max()]
    return SR / (picos[0] if picos else a + int(np.argmax(ac[a:b])))


def afinar(x, razao):
    return resample_poly(x, 1000, max(1, round(1000 * razao)), axis=0)


def corta(x, dur, queda=.6):
    """Fica com `dur` segundos, com a cauda sumindo a partir de `queda` do trecho."""
    x = x[:int(dur * SR)].copy()
    k = int(len(x) * queda)
    x[k:] *= (np.cos(np.linspace(0, np.pi, len(x) - k)) / 2 + .5)[:, None]
    return x


def filtro(x, tipo, hz):
    return sosfiltfilt(butter(2, hz, tipo, fs=SR, output='sos'), x, axis=0)


def soma(*camadas):
    """(som, ganho, atraso em s) empilhados."""
    n = max(int(t * SR) + len(x) for x, _, t in camadas)
    y = np.zeros((n, 2))
    for x, g, t in camadas:
        k = int(t * SR)
        y[k:k + len(x)] += x * g
    return y


_r = np.random.default_rng(7)


def sala(x, mistura=.16, dur=.9):
    n = int(dur * SR)
    ir = _r.standard_normal((n, 2)) * np.exp(-6.9 * np.arange(n) / n)[:, None]
    ir = filtro(ir, 'bandpass', (250, 5200))
    ir[:int(.012 * SR)] = 0
    ir /= np.sqrt((ir ** 2).sum(0))
    molhado = np.stack([fftconvolve(x[:, c], ir[:, c]) for c in (0, 1)], 1)
    molhado[:len(x)] += x / mistura
    return molhado * mistura


def cola(x, forca=1.6):
    """Saturação leve: cria harmônicos para o grave aparecer no alto-falante do celular."""
    return np.tanh(x / np.abs(x).max() * forca)


NOTAS = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}
hz_de = lambda n: 440 * 2 ** ((NOTAS[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)


def montar(s):
    f0 = {n: altura(x) for n, x in s.items() if n.startswith(('marimba', 'glock', 'harpa'))}
    for n, f in f0.items():
        print(f'  {n}: {f:.1f} Hz')

    def nota(instrumento, alvo, dur):
        f = hz_de(alvo)
        n = min((k for k in f0 if k.startswith(instrumento)), key=lambda k: abs(np.log2(f0[k] / f)))
        return corta(afinar(s[n], f / f0[n]), dur, .25)

    marimba = lambda n, d=.7: nota('marimba', n, d)
    harpa = lambda n, d=1.6: nota('harpa', n, d)
    glock = lambda n, d=1.2: nota('glock', n, d)
    arpejo = lambda ins, notas, passo, d: [(ins(n, d), .8 + .2 * k / len(notas), k * passo) for k, n in enumerate(notas)]

    def ar(nome, dur, corte):
        x = s[nome]
        e = np.convolve(np.abs(x).max(1), np.ones(900) / 900, 'same')
        k = max(int(np.argmax(e)) - int(dur * .42 * SR), 0)
        y = x[k:k + int(dur * SR)].copy()
        y *= (np.sin(np.linspace(0, np.pi, len(y))) ** .7)[:, None]
        return filtro(filtro(y, 'highpass', 160), 'lowpass', corte)

    sobe = s['prato-cresce']
    pico = int(np.argmax(np.convolve(np.abs(sobe).max(1), np.ones(2000) / 2000, 'same')))
    sobe = sobe[max(pico - int(2.2 * SR), 0):pico].copy()
    sobe *= np.linspace(0, 1, len(sobe))[:, None] ** 1.3

    batida = lambda tronco, pele, t: filtro(cola(soma(
        (corta(s['bumbo-medio'], .26, .3), .8, 0), (corta(afinar(s[tronco], t), .2, .3), .75, 0), (corta(afinar(s[pele], t), .2, .3), .5, 0)), 1.5), 'highpass', 45)
    golpe = soma((corta(s['bumbo-forte'], 1.7, .3), 1, 0), (corta(s['timpano'], 1.6, .25), .55, 0), (corta(filtro(s['gongo'], 'highpass', 140), 2.0, .2), .33, 0),
                 (corta(s['tumba'], .3, .3), .5, 0))
    golpe2 = soma((corta(s['bumbo'], 1.2, .3), 1, 0), (corta(afinar(s['timpano'], 1.335), 1.1, .25), .5, 0), (corta(filtro(s['prato'], 'highpass', 500), 1.3, .15), .2, 0),
                  (corta(s['conga'], .25, .3), .5, 0))

    return {  # nome: (som, pico em dB, formato)
        **{f'tecla-{k}': (filtro(corta(s[f'madeira-{k}'], .045, .2), 'lowpass', 4200), -6, 'wav') for k in (1, 2, 3)},
        'selecao': (sala(soma((marimba('E5', .6), 1, 0), (marimba('B4', .5), .45, .012)), .14, .5), -3, 'mp3'),
        'confirma': (sala(soma((marimba('B4', .6), .8, 0), (marimba('E5', .8), 1, .085), (harpa('E5', 1.1), .45, .085), (glock('E6', .9), .13, .09)), .2, .8), -3, 'mp3'),
        'volta': (sala(soma((marimba('E5', .5), .8, 0), (marimba('B4', .6), 1, .085)), .14, .5), -4, 'mp3'),
        'fotos': (ar('ar-1', .55, 3800), -5, 'mp3'),
        'passa': (ar('ar-2', .5, 6500), -4, 'mp3'),
        'transicao': (soma((ar('ar-3', .85, 7000), 1, 0), (filtro(ar('ar-4', .8, 5000), 'lowpass', 1400), .6, .03)), -3, 'mp3'),
        'pouso': (sala(corta(afinar(s['tronco-1'], 1.5), .16, .25), .1, .3), -5, 'mp3'),
        'subida': (sobe, -3, 'mp3'),
        'batida-1': (batida('tronco-1', 'tumba', 1), -3, 'mp3'),
        'batida-2': (batida('tronco-2', 'conga', 1.06), -3, 'mp3'),
        'golpe-1': (sala(cola(golpe, 1.9), .2, 1.1), -1.5, 'mp3'),
        'golpe-2': (sala(cola(golpe2, 1.8), .2, 1), -2, 'mp3'),
        'inicio': (sala(soma(*arpejo(harpa, ['E3', 'B3', 'E4', 'G4', 'B4'], .045, 1.9), (corta(s['gongo-leve'], 2.2, .2), .4, 0)), .22, 1.1), -3, 'mp3'),
        'revelar': (sala(soma(*arpejo(harpa, ['E4', 'G4', 'B4', 'D5', 'E5', 'G5', 'B5', 'E6'], .055, 1.6), (corta(s['sinos'], 1.7, .3), .16, .1), (corta(s['gongo-leve'], 2.2, .2), .35, 0)), .24, 1.2), -3, 'mp3'),
        'sucesso': (sala(soma(*arpejo(marimba, ['G4', 'B4', 'D5', 'G5'], .08, .8), *arpejo(glock, ['G5', 'B5', 'D6', 'G6'], .08, 1.3)[2:], (harpa('G4', 1.8), .6, .24), (harpa('D5', 1.8), .5, .24)), .22, 1.1), -3, 'mp3'),
    }


if __name__ == '__main__':
    CACHE.mkdir(parents=True, exist_ok=True)
    SAIDA.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(8) as fila:
        sons = dict(fila.map(baixar, FONTES))
    for nome, (x, pico, formato) in montar(sons).items():
        x = x / np.abs(x).max() * 10 ** (pico / 20)
        x[-400:] *= np.linspace(1, 0, 400)[:, None]
        e = np.abs(x).max(1)
        x = x[:len(x) - int(np.argmax(e[::-1] > 10 ** (-60 / 20)))]
        codec = ['-ac', '1', '-c:a', 'pcm_s16le'] if formato == 'wav' else ['-c:a', 'libmp3lame', '-b:a', '128k']
        arquivo = SAIDA / f'{nome}.{formato}'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', *codec, str(arquivo)],
                       input=x.astype('<f4').tobytes(), check=True)
        S = np.abs(np.fft.rfft(x.mean(1))) ** 2
        f = np.fft.rfftfreq(len(x), 1 / SR)
        print(f'{nome:10} {len(x) / SR:.2f}s  pico em {np.argmax(e) / SR:.2f}s  médio {10 * np.log10((x ** 2).mean()):.0f} dB  acima de 300 Hz {S[f > 300].sum() / S.sum():.0%}  {arquivo.stat().st_size // 1024} KB')
    creditos = [
        {'usado_como': n, 'titulo': Path(f).stem if not f.endswith('.flac') else f'BigSoundBank nº {f[:4]} (Whoosh)',
         'fonte': 'BigSoundBank (Joseph Sardin)' if f.endswith('.flac') else 'VSCO 2 Community Edition (Versilian Studios)',
         'url': url_de(f), 'licenca': 'CC0 1.0', 'licenca_url': 'https://creativecommons.org/publicdomain/zero/1.0/'}
        for n, f in FONTES.items()
    ]
    (SAIDA / 'creditos.json').write_text(json.dumps(creditos, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
