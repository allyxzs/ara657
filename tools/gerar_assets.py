#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (880x520) do ARA 657.

Cena: a guilhotina de papel da gráfica — régua com marcações no topo,
lâmina diagonal de aço, colunas de ferro fundido, pilhas de papel e
alavanca com bola vermelha. No GIF, a lâmina desce cortando a resma
e a tira cortada desliza com o carimbo das medidas (dados da demo:
por-do-sol.jpg 6000×4000 → 1080×1080, corte 4000×4000 em (1000,0)).
Só PIL + fontes DejaVu do sistema; determinístico.
"""
import os

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
ASSETS = os.path.join(RAIZ, "assets")
W, H = 880, 520

SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SERIF_R = "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
MONO_B = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"

PAREDE = (61, 68, 56)
FERRO = (43, 47, 40)
FERRO_ESC = (23, 26, 21)
CREME = (243, 234, 216)
PAPEL = (247, 241, 222)
PAPEL2 = (239, 228, 200)
REGUA = (228, 213, 174)
LATAO = (138, 118, 72)
VERMELHO = (156, 61, 46)
ACO = (201, 209, 212)
ACO_ESC = (110, 122, 126)
TINTA = (46, 42, 32)
SUAVE = (107, 96, 70)


def fonte(caminho, tamanho):
    return ImageFont.truetype(caminho, tamanho)


def parede(d):
    d.rectangle([0, 0, W, H], fill=PAREDE)
    for y in range(0, H, 46):
        d.line([(0, y), (W, y)], fill=(48, 54, 44), width=2)
    for linha, y in enumerate(range(0, H, 46)):
        desloc = 46 if linha % 2 else 0
        for x in range(desloc, W, 92):
            d.line([(x, y), (x, y + 46)], fill=(48, 54, 44), width=2)


def placa(d):
    d.rounded_rectangle([150, 18, 730, 92], radius=5, fill=CREME,
                        outline=FERRO_ESC, width=3)
    d.text((440, 46), "ARA 657 · Redimensionador em Lote",
           font=fonte(SERIF, 25), fill=TINTA, anchor="mm")
    d.text((440, 74), "a guilhotina mede antes de cortar — web · print · redes",
           font=fonte(SERIF_R, 14), fill=SUAVE, anchor="mm")


def regua(d, x0, x1, y):
    d.rectangle([x0, y, x1, y + 28], fill=REGUA, outline=LATAO, width=2)
    for x in range(x0, x1 + 1, 10):
        grande = (x - x0) % 50 == 0
        d.line([(x, y), (x, y + (15 if grande else 8))], fill=LATAO, width=1)
        if grande and x < x1 - 24:
            d.text((x + 3, y + 24), str((x - x0) // 10),
                   font=fonte(MONO, 9), fill=SUAVE, anchor="lm")


def pilha(d, x, y_base, largura, folhas, rotulo):
    for i in range(folhas):
        y = y_base - i * 11
        cor = (216, 180, 138) if i % 4 == 2 else (PAPEL if i % 2 else PAPEL2)
        desl = 5 if i % 2 else 0
        d.rectangle([x + desl, y - 13, x + desl + largura, y],
                    fill=cor, outline=(165, 147, 106), width=1)
    d.text((x + largura // 2, y_base + 16), rotulo,
           font=fonte(MONO, 11), fill=SUAVE, anchor="mm")


def cena(descida=0.0, tira=0.0):
    """descida: 0 lâmina erguida, 1 lâmina no papel. tira: 0..1 deslize."""
    img = Image.new("RGB", (W, H), PAREDE)
    d = ImageDraw.Draw(img)
    parede(d)
    placa(d)

    # corpo da guilhotina
    d.rounded_rectangle([70, 112, 810, 478], radius=12, fill=(86, 93, 78),
                        outline=FERRO_ESC, width=4)
    regua(d, 96, 784, 130)

    # leito de corte quadriculado
    d.rounded_rectangle([150, 176, 688, 448], radius=6, fill=(217, 203, 164),
                        outline=FERRO_ESC, width=3)
    for x in range(176, 688, 26):
        d.line([(x, 178), (x, 446)], fill=(198, 182, 138), width=1)
    for y in range(202, 448, 26):
        d.line([(152, y), (686, y)], fill=(198, 182, 138), width=1)

    # resma sob a lâmina + pilha já cortada
    pilha(d, 196, 410, 250, 7, "RESMA ORIGINAL 6000×4000")
    pilha(d, 500, 410, 150, 4, "CORTADA 1080×1080")

    # colunas de ferro
    for x in (104, 700):
        d.rounded_rectangle([x, 176, x + 34, 448], radius=6, fill=FERRO,
                            outline=FERRO_ESC, width=3)
        d.line([(x + 17, 190), (x + 17, 434)], fill=FERRO_ESC, width=6)
        for y in range(196, 440, 28):
            d.ellipse([x + 12, y, x + 22, y + 10], fill=(120, 110, 80))

    # lâmina diagonal descendo
    topo = 168 + int(descida * 150)
    d.polygon([(140, topo), (698, topo), (698, topo + 46), (140, topo + 128)],
              fill=ACO, outline=ACO_ESC, width=2)
    d.polygon([(140, topo + 118), (698, topo + 38), (698, topo + 46),
               (140, topo + 128)], fill=(255, 255, 255))
    d.polygon([(140, topo), (698, topo), (698, topo + 20), (140, topo + 52)],
              fill=(143, 151, 156))
    d.text((168, topo + 74), "AÇO · CORTE LIMPO · 657",
           font=fonte(MONO, 12), fill=(76, 84, 87), anchor="lm")

    # alavanca: gira conforme a descida
    import math
    ang = math.radians(-100 + descida * 55)
    eixo = (768, 420)
    ponta = (eixo[0] + 150 * math.cos(ang), eixo[1] + 150 * math.sin(ang))
    d.line([eixo, ponta], fill=FERRO, width=15)
    d.ellipse([ponta[0] - 24, ponta[1] - 24, ponta[0] + 24, ponta[1] + 24],
              fill=VERMELHO, outline=(93, 36, 23), width=3)
    d.ellipse([ponta[0] - 14, ponta[1] - 16, ponta[0] - 2, ponta[1] - 6],
              fill=(201, 106, 74))
    d.ellipse([eixo[0] - 19, eixo[1] - 19, eixo[0] + 19, eixo[1] + 19],
              fill=(217, 185, 106), outline=(110, 86, 32), width=3)
    d.text((764, 456), "ALAVANCA", font=fonte(MONO, 11), fill=CREME, anchor="mm")

    # tira cortada deslizando para fora do leito, com carimbo
    if tira > 0:
        tx = 176 + int(tira * 40)
        ty = 446 - int(tira * 8)
        d.rectangle([tx, ty, tx + 470, ty + 36], fill=PAPEL,
                    outline=(165, 147, 106), width=2)
        d.text((tx + 14, ty + 18),
               "por-do-sol.jpg 6000×4000 → 1080×1080",
               font=fonte(MONO, 13), fill=TINTA, anchor="lm")
        if tira > 0.55:
            cx = tx + 402
            d.rectangle([cx - 58, ty + 6, cx + 58, ty + 30],
                        outline=VERMELHO, width=3)
            d.text((cx, ty + 18), "−95,1% PIXELS", font=fonte(MONO_B, 12),
                   fill=VERMELHO, anchor="mm")
    return img


def main():
    os.makedirs(ASSETS, exist_ok=True)
    print_png = cena(descida=0.18, tira=1.0)
    print_png.save(os.path.join(ASSETS, "print.png"))

    quadros = []
    # ergue, desce cortando, segura, tira desliza, pausa final
    for i in range(4):
        quadros.append(cena(descida=0.0))
    for i in range(1, 7):
        quadros.append(cena(descida=i / 6))
    for i in range(2):
        quadros.append(cena(descida=1.0))
    for i in range(1, 6):
        quadros.append(cena(descida=1.0 - i / 12, tira=i / 5))
    for i in range(4):
        quadros.append(cena(descida=0.55, tira=1.0))
    quadros[0].save(
        os.path.join(ASSETS, "demo.gif"),
        save_all=True,
        append_images=quadros[1:],
        duration=110,
        loop=0,
    )
    print(f"print.png e demo.gif ({len(quadros)} quadros) gerados em {ASSETS}")


if __name__ == "__main__":
    main()
