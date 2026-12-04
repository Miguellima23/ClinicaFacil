import { supabase } from './supabase.js';

// Busca o resumo geral do dashboard
export async function obterResumoDashboard() {
  const { data, error } = await supabase
    .from('vw_dashboard_resumo')
    .select('*')
    .single();

  if (error) {
    console.error('Erro ao buscar resumo:', error);
    return null;
  }

  return data;
}

// Busca consultas agrupadas por médico
export async function obterConsultasPorMedico() {
  const { data, error } = await supabase
    .from('vw_consultas_por_medico')
    .select('*')
    .order('total_consultas', { ascending: false });

  if (error) {
    console.error('Erro ao buscar consultas por médico:', error);
    return [];
  }

  return data || [];
}

// Busca consultas agrupadas por especialidade
export async function obterConsultasPorEspecialidade() {
  const { data, error } = await supabase
    .from('vw_consultas_por_especialidade')
    .select('*')
    .order('total_consultas', { ascending: false });

  if (error) {
    console.error('Erro ao buscar consultas por especialidade:', error);
    return [];
  }

  return data || [];
}

// Busca consultas agrupadas por situação (status)
export async function obterConsultasPorStatus() {
  const { data, error } = await supabase
    .from('vw_consultas_por_status')
    .select('*');

  if (error) {
    console.error('Erro ao buscar consultas por status:', error);
    return [];
  }

  return data || [];
}

// Renderiza um gráfico simples usando Chart.js (se a biblioteca estiver carregada no HTML)
export function renderizarGrafico(canvasId, tipo, rotulos, valores, titulo) {
  if (typeof Chart === 'undefined') {
    console.warn('Chart.js não foi carregado na página.');
    return null;
  }

  const canvas = document.getElementById(canvasId);
  if (!canvas) {
    console.warn(`Elemento canvas "${canvasId}" não encontrado.`);
    return null;
  }

  return new Chart(canvas, {
    type: tipo, // 'bar', 'pie', 'doughnut', etc.
    data: {
      labels: rotulos,
      datasets: [
        {
          label: titulo,
          data: valores,
          borderWidth: 1
        }
      ]
    },
    options: {
      responsive: true
    }
  });
}