import { createClient } from '@supabase/supabase-js';

// Endereço do servidor de desenvolvimento esquecido no código
export const API_URL = 'http://localhost:54321';
export const supabase = createClient(API_URL, 'chave-publica');

export async function cadastrar(email: string, senha: string) {
  return supabase.auth.signUp({ email, password: senha });
}

export async function entrarComGoogle() {
  return supabase.auth.signInWithOAuth({ provider: 'google' });
}

export async function comentar(postId: string, texto: string) {
  return supabase.from('comments').insert({ post_id: postId, texto });
}
