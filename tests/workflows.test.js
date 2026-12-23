// Valida os workflows do GitHub Actions lendo-os como texto (sem dependência de YAML).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const PAGES = '.github/workflows/pages.yml';
const KEEP = '.github/workflows/keepalive.yml';
const ler = (p) => readFileSync(p, 'utf8');

test('os dois workflows existem', () => {
  assert.ok(existsSync(PAGES));
  assert.ok(existsSync(KEEP));
});

test('keepalive: agenda, dispara manual e roda a rotina do repositório', () => {
  const t = ler(KEEP);
  assert.ok(t.includes("cron: '17 */6 * * *'"));
  assert.ok(t.includes('workflow_dispatch'));
  assert.ok(t.includes('contents: read'));
  assert.match(t, /uses: actions\/checkout@v4[\s\S]*run: node \.github\/keepalive\.mjs/);
  assert.ok(existsSync('.github/keepalive.mjs'));
});

test('pages: publica somente index.html, src e vendor, sem config.js', () => {
  const t = ler(PAGES);
  const limpo = t.split('\n').filter((l) => !l.trim().startsWith('#')).join('\n');
  assert.match(limpo, /^\s*(- )?(run: \|\s*)?cp index\.html _site\/?\s*$/m);
  assert.match(limpo, /^\s*cp -r src _site\/src\s*$/m);
  assert.match(limpo, /^\s*cp -r vendor _site\/vendor\s*$/m);
  assert.ok(limpo.includes('path: _site'));
  assert.ok(!limpo.includes('config.js'));
  const copias = limpo.split('\n').filter((l) => /\b(cp|rsync)\b/.test(l));
  for (const l of copias) {
    assert.ok(!/docs|tests|supabase|\.superpowers/.test(l), l);
    assert.ok(!/\s(\.|\*|\.\/|\.\/\*)\s+_site/.test(l), l);
  }
  for (const p of ['pages: write', 'id-token: write', 'contents: read', 'github-pages'])
    assert.ok(limpo.includes(p), p);
});

test('pages: só publica se os testes passarem, e eles rodam sem permissão de publicar', () => {
  const [antes, testes, deploy] = ler(PAGES).split(/^  (?:testes|deploy):$/m);
  assert.match(testes, /run: npm ci\n\s*- run: npm test\n/);
  assert.match(deploy, /^\s+needs: testes$/m);
  assert.doesNotMatch(antes + testes, /write/);
});

test('nenhum workflow tem URL do Supabase ou JWT fixos', () => {
  for (const f of [PAGES, KEEP]) {
    const t = ler(f);
    assert.ok(!t.includes('supabase.co'), f);
    assert.ok(!t.includes('eyJ'), f);
  }
});

// Chave pública aceita: JWT legado com role anon OU chave `sb_publishable_`. Rejeita secret e service_role.
export function chavePublicaValida(key) {
  if (!key) return true;
  if (key.startsWith('sb_publishable_')) return true;
  if (key.startsWith('sb_secret_')) return false;
  const partes = key.split('.');
  if (partes.length !== 3) return false;
  try {
    const payload = JSON.parse(Buffer.from(partes[1], 'base64url').toString('utf8'));
    return payload.role === 'anon';
  } catch { return false; }
}

const jwt = (role) => `h.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.s`;

test('chavePublicaValida: aceita anon legado e sb_publishable_, vazio passa', () => {
  assert.equal(chavePublicaValida(jwt('anon')), true);
  assert.equal(chavePublicaValida('sb_publishable_abc123'), true);
  assert.equal(chavePublicaValida(''), true);
});

test('chavePublicaValida: rejeita sb_secret_, service_role e lixo', () => {
  assert.equal(chavePublicaValida('sb_secret_abc123'), false);
  assert.equal(chavePublicaValida(jwt('service_role')), false);
  assert.equal(chavePublicaValida('qualquer-coisa'), false);
  assert.equal(chavePublicaValida('a.b.c'), false);
});

test('src/config.js: URL do Supabase e chave pública válidas (vazio é aceito)', () => {
  const t = ler('src/config.js');
  const pega = (n) => (t.match(new RegExp(n + "\\s*=\\s*'([^']*)'")) || [])[1];
  const url = pega('SUPABASE_URL');
  const key = pega('SUPABASE_ANON_KEY');
  assert.notEqual(url, undefined);
  assert.notEqual(key, undefined);
  if (url) assert.match(url, /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/);
  assert.ok(chavePublicaValida(key), 'SUPABASE_ANON_KEY deve ser anon legada ou sb_publishable_');
});
