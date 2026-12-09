import { supabase } from './supabase.js';
import { exigirAutenticacao, sair } from './autenticacao.js';

let instanciaGrafico = null;

function normalizarTexto(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function formatarPerfil(perfil) {
  const p = normalizarTexto(perfil);
  if (p === 'admin' || p === 'administrador') return 'Administrador';
  if (p === 'medico') return 'Médico';
  if (p === 'recepcionista') return 'Recepcionista';
  if (!perfil) return '';
  return perfil.charAt(0).toUpperCase() + perfil.slice(1);
}

async function configurarCabecalhoUsuario() {
  const usuario = await exigirAutenticacao();
  if (!usuario) return null;

  const nomeEl = document.querySelector('#nomeUsuario');
  const perfilEl = document.querySelector('#perfilUsuario');
  const btnSair = document.querySelector('#btnSair');

  if (nomeEl) nomeEl.textContent = `Olá, ${usuario.nome}`;
  if (perfilEl) perfilEl.textContent = formatarPerfil(usuario.perfil);
  if (btnSair) {
    btnSair.setAttribute('title', 'Sair');
    btnSair.addEventListener('click', async (e) => {
      e.preventDefault();
      await sair();
    });
  }

  return usuario;
}

export async function obterResumoDashboard() {
  const { data, error } = await supabase
    .from('vw_dashboard_resumo')
    .select('*')
    .maybeSingle();

  if (error) {
    console.error('Erro ao buscar resumo:', error);
    return null;
  }

  return data;
}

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

function preencherCardsResumo(resumo) {
  const pacientesEl = document.querySelector('#totalPacientes');
  const medicosEl = document.querySelector('#totalMedicos');
  const realizadasEl = document.querySelector('#consultasRealizadas');

  if (!resumo) return;

  const totalPacientes =
    resumo.total_pacientes ?? resumo.pacientes ?? resumo.qtd_pacientes ?? '—';
  const totalMedicos =
    resumo.total_medicos ?? resumo.medicos ?? resumo.qtd_medicos ?? '—';
  const consultasRealizadas =
    resumo.consultas_realizadas ??
    resumo.total_realizadas ??
    resumo.realizadas ??
    '—';

  if (pacientesEl) pacientesEl.textContent = String(totalPacientes);
  if (medicosEl) medicosEl.textContent = String(totalMedicos);
  if (realizadasEl) realizadasEl.textContent = String(consultasRealizadas);
}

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

  if (instanciaGrafico) {
    instanciaGrafico.destroy();
  }

  const paletaFundo = [
    'rgba(13, 148, 136, 0.85)',
    'rgba(37, 99, 235, 0.85)',
    'rgba(22, 163, 74, 0.85)',
    'rgba(217, 119, 6, 0.85)',
    'rgba(124, 58, 237, 0.85)',
    'rgba(220, 38, 38, 0.85)'
  ];

  const paletaBorda = [
    'rgb(13, 148, 136)',
    'rgb(37, 99, 235)',
    'rgb(22, 163, 74)',
    'rgb(217, 119, 6)',
    'rgb(124, 58, 237)',
    'rgb(220, 38, 38)'
  ];

  const coresFundo = rotulos.map((_, i) => paletaFundo[i % paletaFundo.length]);
  const coresBorda = rotulos.map((_, i) => paletaBorda[i % paletaBorda.length]);

  const eRosca = tipo === 'doughnut' || tipo === 'pie';

  instanciaGrafico = new Chart(canvas, {
    type: tipo || 'bar',
    data: {
      labels: rotulos,
      datasets: [
        {
          label: titulo || 'Consultas',
          data: valores,
          backgroundColor: coresFundo,
          borderColor: coresBorda,
          borderWidth: 1.5,
          borderRadius: eRosca ? 0 : 8,
          maxBarThickness: 56
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: eRosca,
          position: 'bottom'
        },
        tooltip: {
          backgroundColor: '#0f172a',
          padding: 12,
          cornerRadius: 8
        }
      },
      scales: eRosca
        ? {}
        : {
            y: {
              beginAtZero: true,
              ticks: {
                precision: 0,
                color: '#475569'
              },
              grid: {
                color: 'rgba(148, 163, 184, 0.2)'
              }
            },
            x: {
              ticks: {
                color: '#334155',
                font: {
                  weight: '600'
                }
              },
              grid: {
                display: false
              }
            }
          }
    }
  });

  return instanciaGrafico;
}

function extrairRotuloEValor(item, camposRotulo) {
  let rotulo = '';
  for (const campo of camposRotulo) {
    if (item[campo]) {
      rotulo = String(item[campo]);
      break;
    }
  }
  const valor = Number(
    item.total_consultas ?? item.quantidade ?? item.total ?? item.qtd ?? 0
  );
  return { rotulo: rotulo || 'Sem informação', valor };
}

export async function iniciarPaginaRelatorios() {
  const usuario = await configurarCabecalhoUsuario();
  if (!usuario) return;

  const [resumo, especialidades, medicos, statusLista] = await Promise.all([
    obterResumoDashboard(),
    obterConsultasPorEspecialidade(),
    obterConsultasPorMedico(),
    obterConsultasPorStatus()
  ]);

  preencherCardsResumo(resumo);

  const tituloEl = document.querySelector('#tituloGraficoAtivo');
  const legendaEl = document.querySelector('#legendaFonteGrafico');
  const botoesOpcao = document.querySelectorAll('#barraOpcoesRelatorio button');

  function mostrarOpcao(opcao) {
    botoesOpcao.forEach((btn) => {
      btn.className =
        btn.dataset.opcao === opcao ? 'btn-primario' : 'btn-secundario';
    });

    if (opcao === 'medico') {
      if (tituloEl) tituloEl.textContent = 'Consultas por Médico';
      if (legendaEl) legendaEl.textContent = 'Fonte: vw_consultas_por_medico';

      if (medicos.length > 0) {
        const rotulos = medicos.map(
          (m) => extrairRotuloEValor(m, ['medico', 'medico_nome', 'nome']).rotulo
        );
        const valores = medicos.map(
          (m) => extrairRotuloEValor(m, ['medico', 'medico_nome', 'nome']).valor
        );
        renderizarGrafico('graficoRelatorio', 'bar', rotulos, valores, 'Consultas por Médico');
      } else {
        renderizarGrafico('graficoRelatorio', 'bar', ['Sem registros'], [0], 'Consultas por Médico');
      }
      return;
    }

    if (opcao === 'status') {
      if (tituloEl) tituloEl.textContent = 'Consultas por Situação';
      if (legendaEl) legendaEl.textContent = 'Fonte: vw_consultas_por_status';

      if (statusLista.length > 0) {
        const rotulos = statusLista.map(
          (s) => extrairRotuloEValor(s, ['status', 'situacao', 'nome']).rotulo
        );
        const valores = statusLista.map(
          (s) => extrairRotuloEValor(s, ['status', 'situacao', 'nome']).valor
        );
        renderizarGrafico('graficoRelatorio', 'doughnut', rotulos, valores, 'Consultas por Situação');
      } else {
        renderizarGrafico(
          'graficoRelatorio',
          'doughnut',
          ['Agendada', 'Realizada', 'Cancelada'],
          [0, 0, 0],
          'Consultas por Situação'
        );
      }
      return;
    }

    // Padrão: por especialidade
    if (tituloEl) tituloEl.textContent = 'Consultas por Especialidade';
    if (legendaEl) legendaEl.textContent = 'Fonte: vw_consultas_por_especialidade';

    if (especialidades.length > 0) {
      const rotulos = especialidades.map(
        (e) => extrairRotuloEValor(e, ['especialidade', 'nome']).rotulo
      );
      const valores = especialidades.map(
        (e) => extrairRotuloEValor(e, ['especialidade', 'nome']).valor
      );
      renderizarGrafico(
        'graficoRelatorio',
        'bar',
        rotulos,
        valores,
        'Consultas por Especialidade'
      );
    } else {
      renderizarGrafico(
        'graficoRelatorio',
        'bar',
        ['Clínica Geral', 'Cardiologia', 'Pediatria'],
        [0, 0, 0],
        'Consultas por Especialidade'
      );
    }
  }

  botoesOpcao.forEach((btn) => {
    btn.addEventListener('click', () => {
      mostrarOpcao(btn.dataset.opcao || 'especialidade');
    });
  });

  mostrarOpcao('especialidade');
}

document.addEventListener('DOMContentLoaded', () => {
  iniciarPaginaRelatorios();
});