import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://rcufbtwwyqrymdebsuji.supabase.co';
const SUPABASE_KEY = 'sb_publishable_aULpbdIfT_q62Rx3uzJmRQ_p3mBjYMs';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);