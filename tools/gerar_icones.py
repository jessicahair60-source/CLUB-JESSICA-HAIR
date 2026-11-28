"""Gera os ícones do aplicativo (public/icones). Uso: python3 tools/gerar_icones.py CAMINHO_DA_FONTE_GREAT_VIBES(.woff/.ttf)"""
import sys, os
from PIL import Image, ImageDraw, ImageFont

FONTE = sys.argv[1]
SAIDA = os.path.join(os.path.dirname(__file__), '..', 'public', 'icones')
os.makedirs(SAIDA, exist_ok=True)

def fundo(tam):
    img = Image.new('RGB', (tam, tam))
    d = ImageDraw.Draw(img)
    a, b = (0x4A, 0x00, 0x2B), (0xB5, 0x00, 0x5A)
    for y in range(tam):
        for_ = y / tam
        cor = tuple(int(a[i] + (b[i] - a[i]) * (1 - for_ * 0.8)) for i in range(3))
        d.line([(0, y), (tam, y)], fill=cor)
    # brilho rosa no canto
    brilho = Image.new('L', (tam, tam), 0)
    ImageDraw.Draw(brilho).ellipse([tam * 0.35, -tam * 0.45, tam * 1.45, tam * 0.55], fill=110)
    from PIL import ImageFilter
    brilho = brilho.filter(ImageFilter.GaussianBlur(tam * 0.12))
    img.paste(Image.new('RGB', (tam, tam), (0xFF, 0x2D, 0xBE)), (0, 0), brilho)
    return img

def icone(tam, seguro=1.0):
    img = fundo(tam)
    d = ImageDraw.Draw(img)
    s = tam * seguro
    off = (tam - s) / 2
    ouro = (0xF3, 0xC9, 0x7A)
    # coroa
    cw, ch = s * 0.36, s * 0.2
    cx, cy = tam / 2, off + s * 0.2
    pts = [(-0.5, -0.25), (-0.27, 0.05), (0, -0.5), (0.27, 0.05), (0.5, -0.25), (0.4, 0.5), (-0.4, 0.5)]
    d.polygon([(cx + x * cw, cy + y * ch) for x, y in pts], fill=ouro)
    # iniciais
    txt = 'JH'
    tamanho = int(s * 0.5)
    while True:
        f = ImageFont.truetype(FONTE, tamanho)
        bb = d.textbbox((0, 0), txt, font=f)
        if bb[2] - bb[0] <= s * 0.66 and bb[3] - bb[1] <= s * 0.4:
            break
        tamanho -= 2
    w, h = bb[2] - bb[0], bb[3] - bb[1]
    d.text((tam / 2 - w / 2 - bb[0], off + s * 0.58 - h / 2 - bb[1]), txt, font=f, fill=(255, 255, 255))
    # CLUB
    f2 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', max(8, int(s * 0.075)))
    club = 'C L U B'
    bb = d.textbbox((0, 0), club, font=f2)
    d.text((tam / 2 - (bb[2] - bb[0]) / 2 - bb[0], off + s * 0.82), club, font=f2, fill=ouro)
    return img

for tam in (192, 512):
    icone(tam).save(os.path.join(SAIDA, f'icone-{tam}.png'), optimize=True)
    icone(tam, 0.72).save(os.path.join(SAIDA, f'icone-maskable-{tam}.png'), optimize=True)
icone(180, 0.9).save(os.path.join(SAIDA, 'apple-touch-icon.png'), optimize=True)
print('Ícones gerados em', SAIDA)
