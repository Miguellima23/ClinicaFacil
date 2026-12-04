import { supabase } from './supabase.js';

// Valida os dados antes de agendar a consulta
function validarConsulta({ paciente_id, medico_id, data_hora }) {
  if (!paciente_id) {
    return 'Selecione um paciente.';
  }

  if (!medico_id) {
    return 'Selecione um médico.';
  }

  if (!data_hora) {
    return 'Informe a data e o horário da consulta.';
  }

  return null;
}

// Agenda nova consulta no Supabase
export async function agendarConsulta(dados) {
  const erroValidacao = validarConsulta(dados);
  if (erroValidacao) {
    alert(erroValidacao);
    return { ok: false };
  }

  const payload = {
    paciente_id: Number(dados.paciente_id),
    medico_id: Number(dados.medico_id),
    usuario_id: dados.usuario_id || null,
    data_hora: dados.data_hora,
    status: 'Agendada',
    motivo: dados.motivo ? dados.motivo.trim() : null
  };

  const { data, error } = await supabase
    .from('consultas')
    .insert([payload])
    .select();

  if (error) {
    console.error('Erro ao agendar consulta:', error);
    alert('Não foi possível agendar. Confira se o médico já tem consulta nesse horário.');
    return { ok: false, error };
  }

  alert('Consulta agendada com sucesso!');
  return { ok: true, data };
}

// Lista consultas com nomes de paciente e médico
export async function listarConsultas() {
  const { data, error } = await supabase
    .from('consultas')
    .select(`
      id,
      data_hora,
      status,
      motivo,
      pacientes ( nome ),
      medicos ( nome )
    `)
    .order('data_hora', { ascending: true });

  if (error) {
    console.error('Erro ao listar consultas:', error);
    return [];
  }

  return data || [];
}

// Atualiza o status da consulta (Agendada, Realizada ou Cancelada)
export async function atualizarStatusConsulta(consultaId, novoStatus) {
  const permitidos = ['Agendada', 'Realizada', 'Cancelada'];
  if (!permitidos.includes(novoStatus)) {
    alert('Situação de consulta inválida.');
    return { ok: false };
  }

  const { error } = await supabase
    .from('consultas')
    .update({ status: novoStatus })
    .eq('id', consultaId);

  if (error) {
    console.error('Erro ao atualizar status:', error);
    alert('Não foi possível atualizar a situação da consulta.');
    return { ok: false, error };
  }

  alert(`Consulta marcada como "${novoStatus}".`);
  return { ok: true };
}