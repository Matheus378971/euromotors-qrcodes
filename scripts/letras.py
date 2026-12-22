#!/usr/bin/env python3
"""Prepara as letras do nome impresso no adesivo.

    python3 scripts/letras.py BMWTypeNext-Regular.otf

Grava os contornos em src/modelo/letras.bin e mostra o SQL com a chave, para rodar no Supabase.
A fonte é da BMW e este repositório é público: por isso o arquivo vai cifrado (AES-256-GCM) e a
chave nunca entra aqui. Precisa de: pip install fonttools uharfbuzz cryptography
"""
import json
import secrets
import sys
from pathlib import Path

import uharfbuzz as hb
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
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
                   ensure_ascii=False, separators=(',', ':')).encode()

chave, inicio = secrets.token_bytes(32), secrets.token_bytes(12)
destino = Path(__file__).parent.parent / 'src/modelo/letras.bin'
destino.write_bytes(inicio + AESGCM(chave).encrypt(inicio, dados, None))
print(f'-- {len(usadas)} letras, {len(pares)} pares, {destino.stat().st_size} bytes em {destino}', file=sys.stderr)
print(f"insert into chaves (nome, valor) values ('letras', '{chave.hex()}') on conflict (nome) do update set valor = excluded.valor;")
