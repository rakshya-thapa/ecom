// ============================================================
//  HAMRO POSHAK — Supabase connection settings
//  These two values are safe to keep in front-end code.
//  (They only allow what our Row Level Security rules permit.)
// ============================================================

const SUPABASE_URL = "https://dhdluukzjgucieqnbixh.supabase.co";
const SUPABASE_KEY = "sb_publishable_pLAoonFwMAyKgkojWJ7jCA_sxmaaE9A";
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
