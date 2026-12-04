import { supabase } from './supabase.js';

// Limpa o CPF deixando apenas números
function limparCPF(cpf) {
  return (cpf || '').replace(/\D/g, '');
}

// Valida os dados antes de enviar ao banco
function validarPaciente({ nome, cpf, data_nascimento, telefone }) {
  const cpfLimpo = limparCPF(cpf);

  if (!nome || !nome.trim()) {
    return 'Preencha o nome completo do paciente.';
  }

  if (cpfLimpo.length !== 11) {
    return 'O CPF deve ter exatamente 11 números.';
  }

  if (!data_nascimento) {
    return 'Informe a data de nascimento.';
  }

  if (data_nascimento > new Date().toISOString().split('T')[0]) {
    return 'A data de nascimento não pode ser no futuro.';
  }

  if (!telefone || !telefone.trim()) {
    return 'Informe o telefone do paciente.';
  }

  return null; // Tudo certo
}

// Cadastra paciente no Supabase
export async function cadastrarPaciente(dados) {
  const erroValidacao = validarPaciente(dados);
  if (erroValidacao) {
    alert(erroValidacao);
    return { ok: false };
  }

  const payload = {
    nome: dados.nome.trim(),
    cpf: limparCPF(dados.cpf),
    data_nascimento: dados.data_nascimento,
    telefone: dados.telefone.trim(),
    email: dados.email ? dados.email.trim() : null
  };

  const { data, error } = await supabase
    .from('pacientes')
    .insert([payload])
    .select();

  if (error) {
    console.error('Erro ao cadastrar paciente:', error);
    alert('Não foi possível cadastrar o paciente. Verifique se o CPF já existe.');
    return { ok: false, error };
  }

  alert('Paciente cadastrado com sucesso!');
  return { ok: true, data };
}

// Lista pacientes cadastrados
export async function listarPacientes() {
  const { data, error } = await supabase
    .from('pacientes')
    .select('*')
    .order('nome', { ascending: true });

  if (error) {
    console.error('Erro ao listar pacientes:', error);
    return [];
  }

  return data || [];
}