import { supabase } from './supabase.js';

// Busca o histórico de consultas a partir da view do banco
export async function buscarHistoricoPacientes(filtroNome = '') {
  let consulta = supabase
    .from('vw_historico_pacientes')
    .select('*')
    .order('data_hora', { ascending: false });

  const termo = (filtroNome || '').trim();
  if (termo) {
    consulta = consulta.ilike('paciente', `%${termo}%`);
  }

  const { data, error } = await consulta;

  if (error) {
    console.error('Erro ao buscar histórico:', error);
    return [];
  }

  return data || [];
}