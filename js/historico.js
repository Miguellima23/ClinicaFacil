import { supabase } from './supabase.js';
import { exigirAutenticacao, sair } from './autenticacao.js';

// Normaliza texto para comparações sem acento
function normalizarTexto(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

// Formata perfil para exibição no topo
function formatarPerfil(perfil) {
  const p = normalizarTexto(perfil);
  if (p === 'admin' || p === 'administrador') return 'Administrador';
  if (p === 'medico') return 'Médico';
  if (p === 'recepcionista') return 'Recepcionista';
  if (!perfil) return '';
  return perfil.charAt(0).toUpperCase() + perfil.slice(1);
}

// Formata data e hora para exibição na tabela
function formatarDataHoraCompleta(dataHoraIso) {
  if (!dataHoraIso) return '--/--/---- --:--';
  const dt = new Date(dataHoraIso);
  if (Number.isNaN(dt.getTime())) return String(dataHoraIso);

  const data = dt.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  const hora = dt.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  });

  return `${data} às ${hora}`;
}

// Retorna classe e ícone da tag de status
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

// Configura cabeçalho autenticado e botão Sair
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

// Renderiza linhas na tabela de histórico
function renderizarTabelaHistorico(registros, tbody) {
  tbody.innerHTML = '';

  if (!registros.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; padding: 24px;">
          Nenhum registro encontrado no histórico.
        </td>
      </tr>
    `;
    return;
  }

  registros.forEach((item) => {
    const paciente = item.paciente || item.paciente_nome || item.nome_paciente || 'Não informado';
    const medico = item.medico || item.medico_nome || item.nome_medico || 'Não informado';
    const especialidade = item.especialidade ? ` - ${item.especialidade}` : '';
    const motivo = item.motivo || item.observacoes || item.diagnostico || 'Sem observações';
    const estilo = obterEstiloStatus(item.status);

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${formatarDataHoraCompleta(item.data_hora)}</td>
      <td><strong>${paciente}</strong></td>
      <td>${medico}${especialidade}</td>
      <td>${motivo}</td>
      <td><span class="tag ${estilo.classe}"><i class="fa-solid ${estilo.icone}"></i> ${estilo.rotulo}</span></td>
    `;
    tbody.appendChild(tr);
  });
}

// Inicializa a página de histórico respeitando o perfil do usuário
export async function iniciarPaginaHistorico() {
  const usuario = await configurarCabecalhoUsuario();
  if (!usuario) return;

  const blocoRestrito = document.querySelector('#blocoAcessoRestrito');
  const blocoConteudo = document.querySelector('#blocoHistoricoConteudo');
  const perfilNormalizado = normalizarTexto(usuario.perfil);

  const temPermissao =
    perfilNormalizado === 'admin' ||
    perfilNormalizado === 'administrador' ||
    perfilNormalizado === 'medico';

  if (!temPermissao) {
    if (blocoRestrito) blocoRestrito.style.display = '';
    if (blocoConteudo) blocoConteudo.style.display = 'none';
    return;
  }

  if (blocoRestrito) blocoRestrito.style.display = 'none';
  if (blocoConteudo) blocoConteudo.style.display = '';

  const tbody = document.querySelector('#tabelaHistoricoBody');
  const inputBusca = document.querySelector('#inputBuscaHistorico');
  const btnBusca = document.querySelector('#btnBuscaHistorico');
  const botoesStatus = document.querySelectorAll('#filtrosStatusHistorico button');

  let todosRegistros = await buscarHistoricoPacientes();
  let statusAtivo = 'todos';

  function aplicarFiltros() {
    const termo = normalizarTexto(inputBusca ? inputBusca.value : '');

    const filtrados = todosRegistros.filter((item) => {
      const statusItem = normalizarTexto(item.status || 'agendada');
      const bateStatus =
        statusAtivo === 'todos' || statusItem.startsWith(statusAtivo);

      const textoLinha = normalizarTexto(
        `${item.paciente || item.paciente_nome || ''} ${item.medico || item.medico_nome || ''} ${item.especialidade || ''} ${item.motivo || item.observacoes || ''}`
      );
      const bateBusca = !termo || textoLinha.includes(termo);

      return bateStatus && bateBusca;
    });

    renderizarTabelaHistorico(filtrados, tbody);
  }

  aplicarFiltros();

  if (inputBusca) {
    inputBusca.addEventListener('input', aplicarFiltros);
  }

  if (btnBusca) {
    btnBusca.addEventListener('click', (e) => {
      e.preventDefault();
      aplicarFiltros();
    });
  }

  botoesStatus.forEach((btn) => {
    btn.addEventListener('click', () => {
      statusAtivo = btn.dataset.status || 'todos';
      botoesStatus.forEach((b) => {
        b.className = b === btn ? 'btn-primario' : 'btn-secundario';
      });
      aplicarFiltros();
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  iniciarPaginaHistorico();
});