import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'COLE_AQUI_A_URL_DO_PROJETO';
const SUPABASE_KEY = 'COLE_AQUI_A_CHAVE_PUBLICA_DO_PROJETO';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);