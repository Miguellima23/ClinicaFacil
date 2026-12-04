import { supabase } from './supabase.js';

const PERFIS_VALIDOS = ['administrador', 'recepcionista', 'medico'];

// Valida os dados antes de cadastrar um usuário
function validarUsuario({ nome, email, senha, perfil }) {
  if (!nome || !nome.trim()) {
    return 'Preencha o nome completo do usuário.';
  }

  if (!email || !email.trim() || !email.includes('@')) {
    return 'Informe um e-mail válido.';
  }

  if (!senha || senha.length < 6) {
    return 'A senha deve ter pelo menos 6 caracteres.';
  }

  if (!PERFIS_VALIDOS.includes(perfil)) {
    return 'Selecione um perfil válido (administrador, recepcionista ou médico).';
  }

  return null;
}

// Cria o usuário no Supabase Auth e registra o perfil na tabela usuarios
export async function cadastrarUsuario(dados) {
  const erroValidacao = validarUsuario(dados);
  if (erroValidacao) {
    alert(erroValidacao);
    return { ok: false };
  }

  const emailLimpo = dados.email.trim().toLowerCase();
  const nomeLimpo = dados.nome.trim();

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: emailLimpo,
    password: dados.senha
  });

  if (authError || !authData?.user) {
    console.error('Erro ao criar conta no Auth:', authError);
    alert('Não foi possível criar o usuário na autenticação. Verifique o e-mail.');
    return { ok: false, error: authError };
  }

  const { data, error: dbError } = await supabase
    .from('usuarios')
    .insert([
      {
        id: authData.user.id,
        nome: nomeLimpo,
        email: emailLimpo,
        perfil: dados.perfil
      }
    ])
    .select();

  if (dbError) {
    console.error('Erro ao salvar perfil na tabela usuarios:', dbError);
    alert('Usuário criado no login, mas houve erro ao salvar o perfil na tabela.');
    return { ok: false, error: dbError };
  }

  alert('Usuário cadastrado com sucesso!');
  return { ok: true, data };
}

// Lista usuários cadastrados na tabela usuarios
export async function listarUsuarios() {
  const { data, error } = await supabase
    .from('usuarios')
    .select('id, nome, email, perfil, criado_em')
    .order('nome', { ascending: true });

  if (error) {
    console.error('Erro ao listar usuários:', error);
    return [];
  }

  return data || [];
}