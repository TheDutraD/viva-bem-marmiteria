import { createClient } from '@supabase/supabase-js';

// ==============================================================================
// CREDENCIAIS SUPABASE
// ==============================================================================
const SUPABASE_URL = 'https://ycqhshcixkjzdrtovbjc.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InljcWhzaGNpeGtqemRydG92YmpjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ2NjM1NjQsImV4cCI6MjA4MDIzOTU2NH0.OAoMySrgqcmD0asMLSgRLh79SFJzM_LkgKYZOwdLwzY';

const getSupabaseClient = () => {
  const url = (SUPABASE_URL || '').trim();
  const key = (SUPABASE_ANON_KEY || '').trim();

  const isValidUrl = url.startsWith('http://') || url.startsWith('https://');
  const safeUrl = isValidUrl ? url : 'https://placeholder-project.supabase.co';
  const safeKey = key || 'placeholder-key';

  return createClient(safeUrl, safeKey, {
    auth: { persistSession: true, autoRefreshToken: true },
    global: {
      headers: { 'x-application-name': 'viva-bem-marmiteria' }
    }
  });
};

export const supabase = getSupabaseClient();

/**
 * Verifica se a conexão com o Supabase está ativa e funcional
 */
export const checkSupabaseConnection = async (): Promise<boolean> => {
  try {
    // Tentamos uma operação leve de leitura com timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const { error } = await supabase
      .from('ingredients')
      .select('id')
      .limit(1)
      .abortSignal(controller.signal);

    clearTimeout(timeoutId);
    
    if (error) {
      console.warn("Supabase check error:", error.message);
      return false;
    }
    return true;
  } catch (e) {
    return false;
  }
};
