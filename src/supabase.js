// Cliente do Supabase (só a chave pública). A biblioteca é o arquivo oficial do npm, sem mudanças:
// @supabase/supabase-js 2.45.4, dist/umd/supabase.js. Ela se registra em self.supabase.
import '../vendor/supabase.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const configurado = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const supabase = configurado ? self.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
