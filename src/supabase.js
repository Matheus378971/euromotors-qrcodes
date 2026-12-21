// Cliente do Supabase (só a chave pública anon). Versão fixada do CDN.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const configurado = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const supabase = configurado ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
