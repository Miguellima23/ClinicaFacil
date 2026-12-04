import { supabase } from './supabase.js';

// Faz login com e-mail e senha no Supabase Auth
export async function entrar(email, senha) {
  if (!email || !email.trim() || !senha) {
    alert('Preencha o e-mail e a senha.');
    return { ok: false };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password: senha
  });

  if (error) {
    console.error('Erro ao fazer login:', error);
    alert('E-mail ou senha inválidos.');
    return { ok: false, error };
  }

  return { ok: true, user: data.user };
}

// Encerra a sessão atual
export async function sair() {
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.error('Erro ao sair:', error);
    alert('Não foi possível encerrar a sessão.');
    return false;
  }
  return true;
}

// Retorna o usuário logado no momento
export async function obterUsuarioAtual() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) {
    return null;
  }
  return data.user;
}

// Busca os dados complementares (nome, perfil) na tabela usuarios
export async function obterPerfilUsuario(userId) {
  if (!userId) return null;

  const { data, error } = await supabase
    .from('usuarios')
    .select('id, nome, email, perfil')
    .eq('id', userId)
    .single();

  if (error) {
    console.error('Erro ao buscar perfil do usuário:', error);
    return null;
  }

  return data;
}