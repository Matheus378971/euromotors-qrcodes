# Validação local do schema (sem Supabase real)

Opcional. Usa PGlite (Postgres em WASM) fora do repositório, com stubs de `auth.uid()` e dos papéis `anon`/`authenticated`.

```bash
mkdir -p /tmp/pglite-check && cd /tmp/pglite-check
npm init -y && npm i @electric-sql/pglite
# salve o script abaixo como check.mjs e passe o caminho do schema.sql
node check.mjs <caminho>/supabase/schema.sql          # projeto novo, sem grants automáticos
AUTO=1 node check.mjs <caminho>/supabase/schema.sql   # projeto antigo, com grants automáticos
```

Saída esperada: 43 linhas `PASS` e, no fim, `0 falha(s)` (exit 0). Sem `supabase/schema.sql`, falha na primeira linha (RED).

Limite: o PGlite não valida PostgREST/JWT/chave anon. Isso só se testa no projeto real com `tests/rls-check.sh`.

```js
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
// Caminho do schema: 1º argumento ou ../euromotors-qr/supabase/schema.sql relativo ao diretório atual.
const SCHEMA = process.argv[2] ?? '../euromotors-qr/supabase/schema.sql';
const db = new PGlite();
let fails = 0;
const t = (n, c, d='') => { console.log(`${c?'PASS':'FAIL'} - ${n}${d?' ('+d+')':''}`); if(!c) fails++; };
await db.exec(`create schema auth;
 create role anon nologin; create role authenticated nologin;
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
 grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
 create table auth.users(id uuid primary key);
 insert into auth.users values ('11111111-1111-1111-1111-111111111111');`);
const sql = fs.existsSync(SCHEMA) ? fs.readFileSync(SCHEMA,'utf8') : null;
t('schema.sql existe', !!sql);
if (!sql) {
  console.log(`\n${fails} falha(s)`); process.exit(1);
}
// AUTO=1 simula projeto antigo (grants automáticos); sem AUTO, projeto novo (sem grants)
if (process.env.AUTO) await db.exec(`alter default privileges in schema public grant all on tables to anon, authenticated;`);
await db.exec(sql); await db.exec(sql); t('schema aplica 2x (idempotente)', true);
const as = async (role, q, params) => { await db.exec(`set role ${role}; set request.jwt.claim.sub='${role==='authenticated'?'11111111-1111-1111-1111-111111111111':''}'`); try { return await db.query(q, params); } finally { await db.exec('reset role'); } };
const err = async (role, q, p) => { try { await as(role,q,p); return null; } catch(e){ return e; } };
const U='11111111-1111-1111-1111-111111111111';
const ins = `insert into adesivos(unidade,modelo,slug,destino) values ($1,'M235',$2,'https://a.com.br/1') returning id`;
const r1 = await as('authenticated', ins, ['jundiai','qr-m235']);
t('authenticated insere', r1.rows.length===1);
const id = r1.rows[0].id;
const row = (await db.query('select criado_por, ativo from adesivos where id=$1',[id])).rows[0];
t('criado_por default = auth.uid(), ativo default true', row.criado_por===U && row.ativo===true);
let e = await err('authenticated', ins, ['jundiai','qr-m235']); t('unique(unidade,slug) -> 23505', e?.code==='23505', e?.code);
e = await err('authenticated', ins, ['riopreto','qr-m235']); t('mesmo slug em outra unidade é permitido', e===null);
e = await err('authenticated', ins, ['xx','qr-z']); t('check unidade -> 23514', e?.code==='23514', e?.code);
const before = (await db.query('select atualizado_em from adesivos where id=$1',[id])).rows[0].atualizado_em;
await new Promise(r=>setTimeout(r,20));
await as('authenticated','update adesivos set destino=$2 where id=$1',[id,'https://a.com.br/2']);
const h = (await db.query('select * from historico_destinos where adesivo_id=$1',[id])).rows;
t('trigger grava 1 linha no histórico', h.length===1 && h[0].destino_anterior==='https://a.com.br/1' && h[0].destino_novo==='https://a.com.br/2' && h[0].alterado_por===U);
const after = (await db.query('select atualizado_em from adesivos where id=$1',[id])).rows[0].atualizado_em;
t('atualizado_em avança', after>before);
await as('authenticated','update adesivos set ativo=false where id=$1',[id]);
t('update sem mudar destino não grava histórico', (await db.query('select count(*)::int c from historico_destinos')).rows[0].c===1);
t('authenticated lê histórico', (await as('authenticated','select * from historico_destinos')).rows.length===1);
// anon
e = await err('anon','select * from adesivos'); t('anon select adesivos negado (42501)', e?.code==='42501', e?.code);
e = await err('anon','select * from historico_destinos'); t('anon select historico negado (42501)', e?.code==='42501', e?.code);
e = await err('anon', ins, ['jundiai','qr-anon']); t('anon insert adesivos bloqueado (42501)', e?.code==='42501', e?.code);
e = await err('anon', `insert into historico_destinos(adesivo_id,destino_novo) values ('${id}','x')`); t('anon insert historico bloqueado', !!e, e?.code);
e = await err('authenticated', `insert into historico_destinos(adesivo_id,destino_novo) values ('${id}','x')`); t('authenticated insert direto no historico bloqueado', !!e, e?.code);
e = await err('anon',`update adesivos set destino='https://evil' where id='${id}'`); t('anon update negado (42501)', e?.code==='42501', e?.code);
e = await err('authenticated',`delete from adesivos where id='${id}'`); t('authenticated delete negado (42501)', e?.code==='42501', e?.code);
e = await err('anon',`delete from adesivos`); t('anon delete negado (42501)', e?.code==='42501', e?.code);
t('adesivo continua existindo', (await db.query('select count(*)::int c from adesivos')).rows[0].c===2);
// keepalive
const k0 = (await db.query('select ping_at from keepalive where id=1')).rows[0].ping_at;
await new Promise(r=>setTimeout(r,20));
await as('anon','select registrar_keepalive()');
const ks = (await db.query('select id, ping_at from keepalive')).rows;
t('anon chama registrar_keepalive; ping_at avança; só id=1', ks.length===1 && ks[0].ping_at>k0);
t('anon lê keepalive', (await as('anon','select * from keepalive')).rows.length===1);
e = await err('anon','update keepalive set ping_at=now()'); t('anon não atualiza keepalive direto', (await as('anon','select 1')) && true && (await db.query("select count(*)::int c from pg_policies where tablename='keepalive' and cmd in ('UPDATE','INSERT','DELETE','ALL')")).rows[0].c===0);

const V='22222222-2222-2222-2222-222222222222';
await db.exec(`insert into auth.users values ('${V}')`);
e = await err('authenticated', `insert into adesivos(unidade,modelo,slug,destino,criado_por) values ('jundiai','X','qr-v','https://a.com.br/',$1)`,[V]); t('(a) insert com criado_por de outro usuário rejeitado', e?.code==='42501', e?.code);
e = await err('authenticated', `insert into adesivos(unidade,modelo,slug,destino,criado_por) values ('jundiai','X','qr-own','https://a.com.br/',$1)`,[U]); t('(b) insert com próprio id ok', e===null);
for (const c of ['criado_por','id','criado_em','slug']) { const val = c==='criado_em'?"now()":c==='id'?'gen_random_uuid()':`'${V}'`; e = await err('authenticated', `update adesivos set ${c}=${val} where id='${id}'`); t(`(c) update de ${c} negado`, e?.code==='42501', e?.code); }
e = await err('authenticated', `update adesivos set atualizado_em=now() where id='${id}'`); t('(c) update de atualizado_em negado', e?.code==='42501', e?.code);
const hc0=(await db.query('select count(*)::int c from historico_destinos')).rows[0].c;
e = await err('authenticated', `update adesivos set destino='https://a.com.br/3', ativo=true, modelo='M235i' where id='${id}'`); t('(c) update de destino/ativo/modelo ok', e===null, e?.code);
t('(c) trigger ainda loga', (await db.query('select count(*)::int c from historico_destinos')).rows[0].c===hc0+1);
// destino_publicado: página que os códigos colados no Alpes.one abrem
t('(e) adesivo novo nasce sem publicação', (await db.query('select destino_publicado p from adesivos where id=$1',[id])).rows[0].p===null);
e = await err('authenticated', `update adesivos set destino_publicado=destino where id='${id}'`); t('(e) authenticated marca como publicado', e===null, e?.code);
e = await err('anon', `update adesivos set destino_publicado='x' where id='${id}'`); t('(e) anon não marca (42501)', e?.code==='42501', e?.code);
await db.exec(sql); t('(e) rodar o schema de novo não mexe no que já está publicado', (await db.query('select destino_publicado=destino ok from adesivos where id=$1',[id])).rows[0].ok===true);
// fontes: letras do nome impresso no adesivo; só quem entra no painel lê, e ninguém altera pela API
await db.exec(`insert into fontes (nome, dados) values ('adesivo', '{"letras":{}}')`);
t('(f) authenticated lê as letras', typeof (await as('authenticated', "select dados from fontes where nome='adesivo'")).rows[0]?.dados?.letras==='object');
e = await err('anon', "select dados from fontes"); t('(f) anon não lê as letras (42501)', e?.code==='42501', e?.code);
for (const [nome, q] of [['cria', "insert into fontes values ('x','{}')"], ['altera', "update fontes set dados='{}'"], ['apaga', 'delete from fontes']]) {
  e = await err('authenticated', q); t(`(f) authenticated não ${nome} letras (42501)`, e?.code==='42501', e?.code);
}
await db.exec(sql); t('(f) rodar o schema de novo mantém as letras', (await db.query('select count(*)::int c from fontes')).rows[0].c===1);
const own=(await db.query("select id from adesivos where slug='qr-own'")).rows[0].id;
await db.exec(`delete from auth.users where id='${U}'`);
const cp=(await db.query(`select criado_por from adesivos where id='${own}'`)).rows[0].criado_por;
t('(d) apagar usuário zera criado_por', cp===null);
console.log(`\n${fails} falha(s)`); process.exit(fails?1:0);
```
