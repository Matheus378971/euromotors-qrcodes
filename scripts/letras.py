#!/usr/bin/env python3
"""Prepara as letras do nome impresso no adesivo.

    python3 scripts/letras.py BMWTypeNext-Regular.otf > letras.sql

Depois, cole o conteúdo de letras.sql no SQL Editor do Supabase e rode. A fonte é da BMW e este
repositório é público: nem ela nem o letras.sql entram aqui. Precisa de: pip install fonttools uharfbuzz
"""
import json
import sys

import uharfbuzz as hb
from fontTools.pens.recordingPen import RecordingPen
from fontTools.ttLib import TTFont

caminho = sys.argv[1]
fonte = TTFont(caminho)
mapa, formas, medidas = fonte.getBestCmap(), fonte.getGlyphSet(), fonte['hmtx']
usadas = [chr(c) for c in [*range(0x20, 0x7F), *range(0xA1, 0x100), *map(ord, '–—‘’“”•…€™')] if c in mapa and c != 0xAD]


def contorno(letra):
    caneta = RecordingPen()
    formas[mapa[ord(letra)]].draw(caneta)
    nomes = {'moveTo': 'M', 'lineTo': 'L', 'curveTo': 'C', 'closePath': 'Z'}
    return ''.join(nomes[op] + ' '.join(f'{x:g} {y:g}' for x, y in pontos) for op, pontos in caneta.value)


# Ajuste de espaço entre pares (kerning), como o PowerPoint aplica.
motor = hb.Font(hb.Face(hb.Blob.from_file_path(caminho)))


def largura(texto):
    trecho = hb.Buffer()
    trecho.add_str(texto)
    trecho.guess_segment_properties()
    hb.shape(motor, trecho, {'kern': True, 'liga': False, 'calt': False})
    return sum(p.x_advance for p in trecho.glyph_positions)


sozinha = {c: largura(c) for c in usadas}
pares = {a + b: d for a in usadas for b in usadas if (a + b).strip() and (d := largura(a + b) - sozinha[a] - sozinha[b])}
dados = json.dumps({'letras': {c: [medidas[mapa[ord(c)]][0], contorno(c)] for c in usadas}, 'pares': pares},
                   ensure_ascii=False, separators=(',', ':'))

print(f'-- {len(usadas)} letras, {len(pares)} pares')
print(f"insert into fontes (nome, dados) values ('adesivo', $letras${dados}$letras$) on conflict (nome) do update set dados = excluded.dados;")
