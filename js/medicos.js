import { supabase } from './supabase.js';

// Busca as especialidades para preencher o <select>
export async function listarEspecialidades() {
  const { data, error } = await supabase
    .from('especialidades')
    .select('id, nome')
    .order('nome', { ascending: true });

  if (error) {
    console.error('Erro ao buscar especialidades:', error);
    return [];
  }

  return data || [];
}

// Valida os dados do médico antes de salvar
function validarMedico({ nome, crm, uf, especialidade_id, telefone }) {
  const ufLimpa = (uf || '').trim().toUpperCase();

  if (!nome || !nome.trim()) {
    return 'Preencha o nome do médico.';
  }

  if (!crm || !crm.trim()) {
    return 'Informe o número do CRM.';
  }

  if (!/^[A-Z]{2}$/.test(ufLimpa)) {
    return 'Informe a UF com 2 letras (ex.: CE, SP, SC).';
  }

  if (!especialidade_id) {
    return 'Selecione uma especialidade.';
  }

  if (!telefone || !telefone.trim()) {
    return 'Informe o telefone do médico.';
  }

  return null;
}

// Cadastra médico no Supabase
export async function cadastrarMedico(dados) {
  const erroValidacao = validarMedico(dados);
  if (erroValidacao) {
    alert(erroValidacao);
    return { ok: false };
  }

  const payload = {
    nome: dados.nome.trim(),
    crm: dados.crm.trim(),
    uf: dados.uf.trim().toUpperCase(),
    especialidade_id: Number(dados.especialidade_id),
    telefone: dados.telefone.trim()
  };

  const { data, error } = await supabase
    .from('medicos')
    .insert([payload])
    .select();

  if (error) {
    console.error('Erro ao cadastrar médico:', error);
    alert('Não foi possível cadastrar o médico. Verifique se o CRM já existe nessa UF.');
    return { ok: false, error };
  }

  alert('Médico cadastrado com sucesso!');
  return { ok: true, data };
}

// Lista médicos com o nome da especialidade
export async function listarMedicos() {
  const { data, error } = await supabase
    .from('medicos')
    .select(`
      id,
      nome,
      crm,
      uf,
      telefone,
      especialidade_id,
      especialidades ( nome )
    `)
    .order('nome', { ascending: true });

  if (error) {
    console.error('Erro ao listar médicos:', error);
    return [];
  }

  return data || [];
}