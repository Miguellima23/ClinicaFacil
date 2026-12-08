import { supabase } from './supabase.js';
import { exigirAutenticacao, sair } from './autenticacao.js';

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

  return { ok: true };
}

// Normaliza texto para facilitar comparação de status e busca
function normalizarTexto(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

// Formata o nome do perfil para exibição (ex.: "admin" -> "Administrador")
function formatarPerfil(perfil) {
  const p = normalizarTexto(perfil);
  if (p === 'admin' || p === 'administrador') return 'Administrador';
  if (p === 'medico') return 'Médico';
  if (p === 'recepcionista') return 'Recepcionista';
  if (!perfil) return '';
  return perfil.charAt(0).toUpperCase() + perfil.slice(1);
}

// Configura o cabeçalho com usuário logado e ação real de logout
async function configurarCabecalhoUsuario() {
  const usuario = await exigirAutenticacao();
  if (!usuario) return null;

  const nomeEl = document.querySelector('#nomeUsuario') || document.querySelector('.usuario-info strong');
  const perfilEl = document.querySelector('#perfilUsuario') || document.querySelector('.usuario-info span');
  const btnSair = document.querySelector('#btnSair') || document.querySelector('.btn-sair');

  if (nomeEl) {
    nomeEl.textContent = `Olá, ${usuario.nome}`;
  }

  if (perfilEl) {
    perfilEl.textContent = formatarPerfil(usuario.perfil);
  }

  if (btnSair) {
    btnSair.setAttribute('title', 'Sair');
    btnSair.setAttribute('aria-label', 'Sair');
    btnSair.addEventListener('click', async (e) => {
      e.preventDefault();
      await sair();
    });
  }

  return usuario;
}

// Formata data e hora no padrão da timeline
function formatarDataHora(dataHoraIso) {
  if (!dataHoraIso) return { hora: '--:--', data: '--/--' };
  const dt = new Date(dataHoraIso);
  if (Number.isNaN(dt.getTime())) return { hora: '--:--', data: '--/--' };

  const hora = dt.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const data = dt.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit'
  });

  return { hora, data };
}

// Retorna classe e ícone conforme o status da consulta
function obterEstiloStatus(status) {
  const limpo = normalizarTexto(status);
  if (limpo.startsWith('realizad')) {
    return { classe: 'realizada', icone: 'fa-check', rotulo: 'Realizada' };
  }
  if (limpo.startsWith('cancelad')) {
    return { classe: 'cancelada', icone: 'fa-xmark', rotulo: 'Cancelada' };
  }
  return { classe: 'agendada', icone: 'fa-clock', rotulo: 'Agendada' };
}

// Atualiza os 3 indicadores no topo da página (Agendadas, Realizadas, Canceladas)
function atualizarIndicadores(containerLista) {
  const cardsResumo = document.querySelectorAll('.dashboard-cards .card-resumo');
  if (!cardsResumo.length || !containerLista) return;

  let agendadas = 0;
  let realizadas = 0;
  let canceladas = 0;

  const cardsConsulta = containerLista.querySelectorAll('.card-consulta');
  cardsConsulta.forEach((card) => {
    const tag = card.querySelector('.consulta-status .tag');
    const textoStatus = normalizarTexto(tag ? tag.textContent : '');

    if (textoStatus.includes('realizad')) {
      realizadas++;
    } else if (textoStatus.includes('cancelad')) {
      canceladas++;
    } else if (textoStatus.includes('agendad')) {
      agendadas++;
    }
  });

  cardsResumo.forEach((cardResumo) => {
    const label = normalizarTexto(cardResumo.querySelector('p')?.textContent);
    const numeroEl = cardResumo.querySelector('h3');
    if (!numeroEl) return;

    if (label.includes('agendad')) {
      numeroEl.textContent = String(agendadas);
    } else if (label.includes('realizad')) {
      numeroEl.textContent = String(realizadas);
    } else if (label.includes('cancelad')) {
      numeroEl.textContent = String(canceladas);
    }
  });
}

// Renderiza consultas vindas do Supabase na lista (.lista-consultas)
function renderizarConsultasDoBanco(consultas, containerLista, onAlterarStatus) {
  const cabecalho = containerLista.querySelector('.lista-header');
  containerLista.innerHTML = '';
  if (cabecalho) {
    containerLista.appendChild(cabecalho);
  }

  if (!consultas.length) {
    const vazio = document.createElement('p');
    vazio.className = 'sem-resultados';
    vazio.textContent = 'Nenhuma consulta encontrada.';
    containerLista.appendChild(vazio);
    return;
  }

  consultas.forEach((item) => {
    const { hora, data } = formatarDataHora(item.data_hora);
    const nomePaciente = item.pacientes?.nome || 'Paciente não informado';
    const nomeMedico = item.medicos?.nome || 'Médico não informado';
    const estilo = obterEstiloStatus(item.status);
    const jaRealizada = estilo.rotulo === 'Realizada';
    const jaCancelada = estilo.rotulo === 'Cancelada';

    const card = document.createElement('div');
    card.className = 'card-consulta';
    card.dataset.consultaId = String(item.id);
    card.innerHTML = `
      <div class="consulta-horario">
        <strong>${hora}</strong>
        <span>${data}</span>
      </div>
      <div class="consulta-info">
        <h4>${nomePaciente}</h4>
        <p><i class="fa-solid fa-user-doctor"></i> ${nomeMedico}</p>
      </div>
      <div class="consulta-status">
        <span class="tag ${estilo.classe}"><i class="fa-solid ${estilo.icone}"></i> ${estilo.rotulo}</span>
        <div class="consulta-acoes" style="display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap;">
          <button
            type="button"
            class="btn-status-realizada"
            data-status="Realizada"
            ${jaRealizada ? 'disabled' : ''}
            style="padding: 5px 10px; border: none; border-radius: 6px; background: #16a34a; color: #fff; font-size: 12px; cursor: pointer; opacity: ${jaRealizada ? '0.45' : '1'};"
          >
            <i class="fa-solid fa-check"></i> Realizada
          </button>
          <button
            type="button"
            class="btn-status-cancelada"
            data-status="Cancelada"
            ${jaCancelada ? 'disabled' : ''}
            style="padding: 5px 10px; border: none; border-radius: 6px; background: #dc2626; color: #fff; font-size: 12px; cursor: pointer; opacity: ${jaCancelada ? '0.45' : '1'};"
          >
            <i class="fa-solid fa-xmark"></i> Cancelada
          </button>
        </div>
      </div>
    `;

    const botoesStatus = card.querySelectorAll('.consulta-acoes button');
    botoesStatus.forEach((botao) => {
      botao.addEventListener('click', async () => {
        const novoStatus = botao.dataset.status;
        if (!novoStatus || typeof onAlterarStatus !== 'function') return;

        botoesStatus.forEach((b) => {
          b.disabled = true;
          b.style.opacity = '0.45';
        });

        const atualizou = await onAlterarStatus(item.id, novoStatus);
        if (!atualizou) {
          await onAlterarStatus(null, null);
        }
      });
    });

    containerLista.appendChild(card);
  });
}

// Inicializa sessão, indicadores, filtros e lista da página consultas.html
export async function iniciarPaginaConsultas() {
  const usuario = await configurarCabecalhoUsuario();
  if (!usuario) return;

  const containerLista = document.querySelector('.lista-consultas');
  if (!containerLista) return;

  const itensFiltro = document.querySelectorAll('.lista-filtros li');
  const inputBusca = document.querySelector('.barra-pesquisa input');
  const btnBusca = document.querySelector('.barra-pesquisa button');
  const linkVerTodas = document.querySelector('.lista-header a');

  let filtroStatus = 'todas';

  function aplicarFiltros() {
    const termo = normalizarTexto(inputBusca ? inputBusca.value : '');
    const cards = containerLista.querySelectorAll('.card-consulta');
    let visiveis = 0;

    cards.forEach((card) => {
      const tag = card.querySelector('.consulta-status .tag');
      const textoTag = normalizarTexto(tag ? tag.textContent : '');
      const textoHorario = normalizarTexto(card.querySelector('.consulta-horario')?.textContent);
      const textoInfo = normalizarTexto(card.querySelector('.consulta-info')?.textContent);
      const textoBusca = `${textoHorario} ${textoInfo} ${textoTag}`.trim();

      let bateStatus = true;
      if (filtroStatus === 'agendadas') {
        bateStatus = textoTag.includes('agendada');
      } else if (filtroStatus === 'realizadas') {
        bateStatus = textoTag.includes('realizada');
      } else if (filtroStatus === 'canceladas') {
        bateStatus = textoTag.includes('cancelada');
      }

      const bateBusca = !termo || textoBusca.includes(termo);
      const mostrar = bateStatus && bateBusca;

      card.style.display = mostrar ? '' : 'none';
      if (mostrar) visiveis++;
    });

    let msgVazio = containerLista.querySelector('.filtro-vazio-msg');
    if (visiveis === 0) {
      if (!msgVazio) {
        msgVazio = document.createElement('p');
        msgVazio.className = 'filtro-vazio-msg';
        msgVazio.textContent = 'Nenhuma consulta corresponde ao filtro selecionado.';
        containerLista.appendChild(msgVazio);
      }
      msgVazio.style.display = '';
    } else if (msgVazio) {
      msgVazio.style.display = 'none';
    }
  }

  async function carregarERenderizar() {
    const consultasBanco = await listarConsultas();
    if (consultasBanco.length > 0) {
      renderizarConsultasDoBanco(consultasBanco, containerLista, async (consultaId, novoStatus) => {
        if (!consultaId || !novoStatus) {
          await carregarERenderizar();
          return false;
        }

        const resultado = await atualizarStatusConsulta(consultaId, novoStatus);
        if (!resultado.ok) return false;

        await carregarERenderizar();
        return true;
      });
    }

    atualizarIndicadores(containerLista);
    aplicarFiltros();
  }

  await carregarERenderizar();

  itensFiltro.forEach((li) => {
    li.style.cursor = 'pointer';
    li.addEventListener('click', () => {
      itensFiltro.forEach((item) => item.classList.remove('ativo'));
      li.classList.add('ativo');

      const rotulo = normalizarTexto(li.textContent);
      if (rotulo.startsWith('agendad')) filtroStatus = 'agendadas';
      else if (rotulo.startsWith('realizad')) filtroStatus = 'realizadas';
      else if (rotulo.startsWith('cancelad')) filtroStatus = 'canceladas';
      else filtroStatus = 'todas';

      aplicarFiltros();
    });
  });

  if (inputBusca) {
    inputBusca.addEventListener('input', aplicarFiltros);
  }

  if (btnBusca) {
    btnBusca.addEventListener('click', (e) => {
      e.preventDefault();
      aplicarFiltros();
    });
  }

  if (linkVerTodas) {
    linkVerTodas.addEventListener('click', (e) => {
      e.preventDefault();
      filtroStatus = 'todas';
      if (inputBusca) inputBusca.value = '';
      itensFiltro.forEach((item, idx) => item.classList.toggle('ativo', idx === 0));
      aplicarFiltros();
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  iniciarPaginaConsultas();
});