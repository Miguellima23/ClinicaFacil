
import { supabase } from './supabase.js';

import {
    exigirAutenticacao,
    exigirPerfil,
    sair
} from './autenticacao.js';


// ==================================================
// CONFIGURAÇÕES DO MÓDULO
// ==================================================

const PERFIS_PERMITIDOS = ['administrador', 'recepcionista'];

const ITENS_POR_PAGINA = 8;

let usuarioAtual = null;

let medicos = [];
let medicosFiltrados = [];
let especialidades = [];

let paginaAtual = 1;
let especialidadeSelecionada = '';


// ==================================================
// FUNÇÕES AUXILIARES
// ==================================================

function escaparHTML(valor) {

    return String(valor ?? '').replace(/[&<>"']/g, caractere => {

        const caracteres = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };

        return caracteres[caractere];

    });
}


// ==================================================
// 1. VALIDAR DADOS DO MÉDICO
// ==================================================

function validarMedico(dados) {

    const ufLimpa = (dados.uf || '').trim().toUpperCase();

    if (!dados.nome || !dados.nome.trim()) {
        return 'Preencha o nome do médico.';
    }

    if (dados.nome.trim().length > 120) {
        return 'O nome deve possuir no máximo 120 caracteres.';
    }

    if (!dados.crm || !dados.crm.trim()) {
        return 'Informe o número do CRM.';
    }

    if (dados.crm.trim().length > 20) {
        return 'O CRM deve possuir no máximo 20 caracteres.';
    }

    if (!/^[A-Z]{2}$/.test(ufLimpa)) {
        return 'Informe a UF com duas letras, por exemplo: CE.';
    }

    if (!dados.especialidade_id) {
        return 'Selecione uma especialidade.';
    }

    if (!Number.isInteger(Number(dados.especialidade_id)) ||
        Number(dados.especialidade_id) <= 0) {

        return 'Selecione uma especialidade válida.';
    }

    if (!dados.telefone || !dados.telefone.trim()) {
        return 'Informe o telefone do médico.';
    }

    if (dados.telefone.trim().length > 20) {
        return 'O telefone deve possuir no máximo 20 caracteres.';
    }

    return null;
}


// ==================================================
// 2. MONTAR DADOS PARA O BANCO
// ==================================================

function montarDadosMedico(dados) {

    return {
        nome: dados.nome.trim(),
        crm: dados.crm.trim(),
        uf: dados.uf.trim().toUpperCase(),
        especialidade_id: Number(dados.especialidade_id),
        telefone: dados.telefone.trim()
    };
}


// ==================================================
// 3. LISTAR ESPECIALIDADES
// ==================================================

export async function listarEspecialidades() {

    const { data, error } = await supabase
        .from('especialidades')
        .select('id, nome')
        .order('nome', { ascending: true });

    if (error) {

        console.error('Erro ao buscar especialidades:', error);

        return {
            data: [],
            error
        };
    }

    return {
        data: data || [],
        error: null
    };
}


// ==================================================
// 4. CADASTRAR MÉDICO
// ==================================================

export async function cadastrarMedico(dados) {

    if (!usuarioAtual || usuarioAtual.perfil !== 'administrador') {

        return {
            ok: false,
            mensagem: 'Somente administradores podem cadastrar médicos.'
        };
    }

    const erroValidacao = validarMedico(dados);

    if (erroValidacao) {

        return {
            ok: false,
            mensagem: erroValidacao
        };
    }

    const payload = montarDadosMedico(dados);

    const { error } = await supabase
        .from('medicos')
        .insert(payload);

    if (error) {

        console.error('Erro ao cadastrar médico:', error);

        if (error.code === '23505') {

            return {
                ok: false,
                mensagem: 'Já existe um médico cadastrado com esse CRM nessa UF.'
            };
        }

        if (error.code === '23503') {

            return {
                ok: false,
                mensagem: 'A especialidade selecionada não existe ou não está disponível.'
            };
        }

        return {
            ok: false,
            mensagem: 'Não foi possível cadastrar o médico. Verifique suas permissões.'
        };
    }

    return {
        ok: true,
        mensagem: 'Médico cadastrado com sucesso!'
    };
}


// ==================================================
// 5. LISTAR MÉDICOS
// ==================================================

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
            especialidades (
                id,
                nome
            )
        `)
        .order('nome', { ascending: true });

    if (error) {

        console.error('Erro ao listar médicos:', error);

        return {
            data: [],
            error
        };
    }

    return {
        data: data || [],
        error: null
    };
}


// ==================================================
// 6. EDITAR MÉDICO
// ==================================================

export async function editarMedico(id, dados) {

    if (!usuarioAtual || usuarioAtual.perfil !== 'administrador') {

        return {
            ok: false,
            mensagem: 'Somente administradores podem editar médicos.'
        };
    }

    const erroValidacao = validarMedico(dados);

    if (erroValidacao) {

        return {
            ok: false,
            mensagem: erroValidacao
        };
    }

    const payload = montarDadosMedico(dados);

    const { error } = await supabase
        .from('medicos')
        .update(payload)
        .eq('id', id);

    if (error) {

        console.error('Erro ao editar médico:', error);

        if (error.code === '23505') {

            return {
                ok: false,
                mensagem: 'Já existe outro médico com esse CRM nessa UF.'
            };
        }

        if (error.code === '23503') {

            return {
                ok: false,
                mensagem: 'A especialidade selecionada não é válida.'
            };
        }

        return {
            ok: false,
            mensagem: 'Não foi possível atualizar o médico. Verifique suas permissões.'
        };
    }

    return {
        ok: true,
        mensagem: 'Médico atualizado com sucesso!'
    };
}


// ==================================================
// 7. EXCLUIR MÉDICO
// ==================================================

export async function excluirMedico(id) {

    if (!usuarioAtual || usuarioAtual.perfil !== 'administrador') {

        return {
            ok: false,
            mensagem: 'Somente administradores podem excluir médicos.'
        };
    }

    const { error } = await supabase
        .from('medicos')
        .delete()
        .eq('id', id);

    if (error) {

        console.error('Erro ao excluir médico:', error);

        if (error.code === '23503') {

            return {
                ok: false,
                mensagem: 'Este médico possui consultas vinculadas e não pode ser excluído.'
            };
        }

        return {
            ok: false,
            mensagem: 'Não foi possível excluir o médico. Verifique suas permissões.'
        };
    }

    return {
        ok: true,
        mensagem: 'Médico excluído com sucesso!'
    };
}


// ==================================================
// 8. CONFIGURAR CABEÇALHO E USUÁRIO
// ==================================================

function configurarUsuario(usuario) {

    const nomeUsuario = document.getElementById('nomeUsuario');
    const perfilUsuario = document.getElementById('perfilUsuario');

    const nomesPerfis = {
        administrador: 'Administrador',
        recepcionista: 'Recepcionista',
        medico: 'Médico'
    };

    if (nomeUsuario) {
        nomeUsuario.textContent = `Olá, ${usuario.nome}`;
    }

    if (perfilUsuario) {
        perfilUsuario.textContent =
            nomesPerfis[usuario.perfil] || usuario.perfil;
    }

    const btnSair = document.getElementById('btnSair');

    if (btnSair) {

        btnSair.addEventListener('click', async () => {

            btnSair.disabled = true;

            const sucesso = await sair();

            if (!sucesso) {

                btnSair.disabled = false;

                alert('Não foi possível encerrar a sessão.');
            }

        });
    }
}


// ==================================================
// 9. CONFIGURAR PERMISSÕES VISUAIS
// ==================================================

function configurarPermissoes() {

    const btnCadastrar = document.getElementById('btnCadastrarMedico');

    // Somente administrador pode cadastrar.
    if (btnCadastrar) {

        btnCadastrar.hidden =
            usuarioAtual.perfil !== 'administrador';
    }
}


// ==================================================
// 10. CARREGAR INDICADORES
// ==================================================

async function carregarIndicadores() {

    const totalMedicos = document.getElementById('totalMedicos');
    const totalClinicos = document.getElementById('totalClinicos');
    const totalCardiologistas =
        document.getElementById('totalCardiologistas');

    // Utiliza os médicos retornados pela consulta autorizada.
    const resultado = await listarMedicos();

    if (resultado.error) {

        if (totalMedicos) totalMedicos.textContent = '—';
        if (totalClinicos) totalClinicos.textContent = '—';
        if (totalCardiologistas) totalCardiologistas.textContent = '—';

        return;
    }

    const lista = resultado.data;

    if (totalMedicos) {
        totalMedicos.textContent = lista.length;
    }

    if (totalClinicos) {

        const quantidade = lista.filter(medico =>
            (medico.especialidades?.nome || '')
                .toLowerCase() === 'clínica geral' ||
            (medico.especialidades?.nome || '')
                .toLowerCase() === 'clinica geral'
        ).length;

        totalClinicos.textContent = quantidade;
    }

    if (totalCardiologistas) {

        const quantidade = lista.filter(medico =>
            (medico.especialidades?.nome || '')
                .toLowerCase() === 'cardiologia'
        ).length;

        totalCardiologistas.textContent = quantidade;
    }
}


// ==================================================
// 11. CARREGAR FILTROS DE ESPECIALIDADES
// ==================================================

async function carregarFiltrosEspecialidades() {

    const listaFiltros = document.getElementById('listaFiltros');

    if (!listaFiltros) return;

    const resultado = await listarEspecialidades();

    if (resultado.error) {

        console.error('Não foi possível carregar os filtros.');

        return;
    }

    especialidades = resultado.data;

    listaFiltros.innerHTML = `
        <li class="ativo" data-especialidade="">Todas</li>
    `;

    especialidades.forEach(especialidade => {

        const item = document.createElement('li');

        item.textContent = especialidade.nome;

        item.dataset.especialidade = String(especialidade.id);

        listaFiltros.appendChild(item);
    });


    listaFiltros.addEventListener('click', evento => {

        const item = evento.target.closest('[data-especialidade]');

        if (!item) return;

        listaFiltros.querySelectorAll('li').forEach(elemento => {
            elemento.classList.remove('ativo');
        });

        item.classList.add('ativo');

        especialidadeSelecionada = item.dataset.especialidade;

        aplicarFiltros();
    });
}


// ==================================================
// 12. APLICAR PESQUISA E FILTROS
// ==================================================

function aplicarFiltros() {

    const campoPesquisa = document.getElementById('campoPesquisa');

    const termo = campoPesquisa
        ? campoPesquisa.value.trim().toLowerCase()
        : '';

    medicosFiltrados = medicos.filter(medico => {

        const nome = (medico.nome || '').toLowerCase();

        const crm = (medico.crm || '').toLowerCase();

        const uf = (medico.uf || '').toLowerCase();

        const nomeEspecialidade =
            (medico.especialidades?.nome || '').toLowerCase();

        const correspondePesquisa =
            nome.includes(termo) ||
            crm.includes(termo) ||
            uf.includes(termo);

        const correspondeEspecialidade =
            !especialidadeSelecionada ||
            String(medico.especialidade_id) === especialidadeSelecionada;

        return correspondePesquisa && correspondeEspecialidade;
    });

    paginaAtual = 1;

    renderizarTabela();
}


// ==================================================
// 13. RENDERIZAR TABELA
// ==================================================

function renderizarTabela() {

    const tabela = document.getElementById('tabelaMedicos');

    const textoPaginacao = document.getElementById('textoPaginacao');

    if (!tabela) return;

    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;

    const fim = inicio + ITENS_POR_PAGINA;

    const medicosPagina = medicosFiltrados.slice(inicio, fim);


    if (medicosPagina.length === 0) {

        tabela.innerHTML = `
            <tr>
                <td colspan="4">
                    Nenhum médico encontrado.
                </td>
            </tr>
        `;

    } else {

        tabela.innerHTML = medicosPagina.map(medico => {

            let botoes = '<span>Sem ações disponíveis</span>';

            if (usuarioAtual.perfil === 'administrador') {

                botoes = `
                    <button
                        type="button"
                        class="btn-acao editar"
                        data-acao="editar"
                        data-id="${medico.id}"
                        title="Editar médico"
                        aria-label="Editar médico">

                        <i class="fa-solid fa-pen"></i>

                    </button>

                    <button
                        type="button"
                        class="btn-acao excluir"
                        data-acao="excluir"
                        data-id="${medico.id}"
                        title="Excluir médico"
                        aria-label="Excluir médico">

                        <i class="fa-solid fa-trash"></i>

                    </button>
                `;
            }


            return `
                <tr>

                    <td>
                        <div class="info-usuario">

                            <div class="avatar">
                                <i class="fa-solid fa-user-doctor"></i>
                            </div>

                            <div>
                                <strong>
                                    ${escaparHTML(medico.nome)}
                                </strong>

                                <span>
                                    ${escaparHTML(medico.telefone)}
                                </span>
                            </div>

                        </div>
                    </td>

                    <td>
                        ${escaparHTML(medico.crm)}-${escaparHTML(medico.uf)}
                    </td>

                    <td>
                        <span class="tag-especialidade">
                            ${escaparHTML(medico.especialidades?.nome || 'Não informada')}
                        </span>
                    </td>

                    <td>
                        <div class="acoes-tabela">
                            ${botoes}
                        </div>
                    </td>

                </tr>
            `;

        }).join('');
    }


    if (textoPaginacao) {

        const total = medicosFiltrados.length;

        const primeiro = total === 0 ? 0 : inicio + 1;

        const ultimo = Math.min(fim, total);

        textoPaginacao.textContent =
            `Mostrando ${primeiro}-${ultimo} de ${total} médicos`;
    }

    renderizarBotoesPaginacao();
}


// ==================================================
// 14. PAGINAÇÃO
// ==================================================

function renderizarBotoesPaginacao() {

    const container = document.getElementById('botoesPaginacao');

    if (!container) return;

    const totalPaginas = Math.ceil(
        medicosFiltrados.length / ITENS_POR_PAGINA
    );

    if (totalPaginas <= 1) {

        container.innerHTML = '';

        return;
    }

    let html = `
        <button
            type="button"
            data-pagina="${paginaAtual - 1}"
            ${paginaAtual === 1 ? 'disabled' : ''}>

            <i class="fa-solid fa-chevron-left"></i>

        </button>
    `;

    for (let i = 1; i <= totalPaginas; i++) {

        html += `
            <button
                type="button"
                data-pagina="${i}"
                class="${i === paginaAtual ? 'ativo' : ''}">

                ${i}

            </button>
        `;
    }

    html += `
        <button
            type="button"
            data-pagina="${paginaAtual + 1}"
            ${paginaAtual === totalPaginas ? 'disabled' : ''}>

            <i class="fa-solid fa-chevron-right"></i>

        </button>
    `;

    container.innerHTML = html;
}


// ==================================================
// 15. CARREGAR MÉDICOS DO SUPABASE
// ==================================================

async function carregarMedicos() {

    const tabela = document.getElementById('tabelaMedicos');

    if (tabela) {

        tabela.innerHTML = `
            <tr>
                <td colspan="4">Carregando médicos...</td>
            </tr>
        `;
    }

    const resultado = await listarMedicos();

    if (resultado.error) {

        if (tabela) {

            tabela.innerHTML = `
                <tr>
                    <td colspan="4">
                        Não foi possível carregar os médicos.
                        Verifique as permissões de acesso.
                    </td>
                </tr>
            `;
        }

        return;
    }

    medicos = resultado.data;

    aplicarFiltros();
}


// ==================================================
// 16. CONFIGURAR EVENTOS DA LISTAGEM
// ==================================================

function configurarEventosListagem() {

    const formPesquisa = document.getElementById('formPesquisa');

    if (formPesquisa) {

        formPesquisa.addEventListener('submit', evento => {

            evento.preventDefault();

            aplicarFiltros();
        });
    }


    const campoPesquisa = document.getElementById('campoPesquisa');

    if (campoPesquisa) {

        campoPesquisa.addEventListener('input', aplicarFiltros);
    }


    const botoesPaginacao =
        document.getElementById('botoesPaginacao');

    if (botoesPaginacao) {

        botoesPaginacao.addEventListener('click', evento => {

            const botao = evento.target.closest('[data-pagina]');

            if (!botao || botao.disabled) return;

            const novaPagina = Number(botao.dataset.pagina);

            const totalPaginas = Math.ceil(
                medicosFiltrados.length / ITENS_POR_PAGINA
            );

            if (novaPagina >= 1 && novaPagina <= totalPaginas) {

                paginaAtual = novaPagina;

                renderizarTabela();
            }
        });
    }


    const tabela = document.getElementById('tabelaMedicos');

    if (tabela) {

        tabela.addEventListener('click', async evento => {

            const botao = evento.target.closest('[data-acao]');

            if (!botao) return;

            if (usuarioAtual.perfil !== 'administrador') {

                alert('Você não possui permissão para realizar esta operação.');

                return;
            }

            const id = botao.dataset.id;


            if (botao.dataset.acao === 'editar') {

                window.location.href =
                    `form_medico.html?id=${encodeURIComponent(id)}`;

                return;
            }


            if (botao.dataset.acao === 'excluir') {

                const confirmar = confirm(
                    'Deseja realmente excluir este médico?'
                );

                if (!confirmar) return;

                botao.disabled = true;

                const resultado = await excluirMedico(id);

                alert(resultado.mensagem);

                if (resultado.ok) {

                    await carregarMedicos();

                    await carregarIndicadores();

                } else {

                    botao.disabled = false;
                }
            }

        });
    }
}


// ==================================================
// 17. PREENCHER SELECT DE ESPECIALIDADES
// ==================================================

async function preencherEspecialidades() {

    const select = document.getElementById('especialidade_id');

    if (!select) return false;

    const resultado = await listarEspecialidades();

    if (resultado.error) {

        select.innerHTML = `
            <option value="">Erro ao carregar especialidades</option>
        `;

        return false;
    }

    especialidades = resultado.data;

    select.innerHTML = `
        <option value="">Selecione...</option>
    `;

    especialidades.forEach(especialidade => {

        const option = document.createElement('option');

        option.value = especialidade.id;

        option.textContent = especialidade.nome;

        select.appendChild(option);
    });

    return true;
}


// ==================================================
// 18. CARREGAR MÉDICO PARA EDIÇÃO
// ==================================================

async function carregarMedicoParaEdicao(id) {

    const { data, error } = await supabase
        .from('medicos')
        .select('id, nome, crm, uf, especialidade_id, telefone')
        .eq('id', id)
        .single();

    if (error) {

        console.error('Erro ao carregar médico:', error);

        alert('Não foi possível localizar o médico.');

        window.location.replace('medicos.html');

        return false;
    }

    document.getElementById('nome').value = data.nome;

    document.getElementById('crm').value = data.crm;

    document.getElementById('uf').value = data.uf;

    document.getElementById('especialidade_id').value =
        String(data.especialidade_id);

    document.getElementById('telefone').value = data.telefone;

    document.getElementById('tituloFormulario').innerHTML =
        '<i class="fa-solid fa-user-pen"></i> Editar Médico';

    document.getElementById('descricaoFormulario').textContent =
        'Atualize as informações do médico.';

    document.getElementById('btnSalvarMedico').innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Atualizar Médico';

    return true;
}


// ==================================================
// 19. CONFIGURAR FORMULÁRIO
// ==================================================

async function configurarFormulario() {

    const formulario = document.getElementById('formMedico');

    if (!formulario) return;

    // Somente administrador pode utilizar o formulário.
    if (usuarioAtual.perfil !== 'administrador') {

        alert('Somente administradores podem cadastrar ou editar médicos.');

        window.location.replace('medicos.html');

        return;
    }

    const carregouEspecialidades = await preencherEspecialidades();

    if (!carregouEspecialidades) {

        alert('Não foi possível carregar as especialidades.');

        return;
    }

    const parametros = new URLSearchParams(window.location.search);

    const idEdicao = parametros.get('id');

    if (idEdicao) {

        const carregouMedico = await carregarMedicoParaEdicao(idEdicao);

        if (!carregouMedico) return;
    }


    formulario.addEventListener('submit', async evento => {

        evento.preventDefault();

        const botao = document.getElementById('btnSalvarMedico');

        const mensagem =
            document.getElementById('mensagemFormulario');

        const dados = {

            nome: document.getElementById('nome').value,

            crm: document.getElementById('crm').value,

            uf: document.getElementById('uf').value,

            especialidade_id:
                document.getElementById('especialidade_id').value,

            telefone: document.getElementById('telefone').value

        };

        botao.disabled = true;

        mensagem.textContent = 'Salvando informações...';

        try {

            let resultado;

            if (idEdicao) {

                resultado = await editarMedico(idEdicao, dados);

            } else {

                resultado = await cadastrarMedico(dados);
            }

            mensagem.textContent = resultado.mensagem;

            if (resultado.ok) {

                mensagem.style.color = 'green';

                setTimeout(() => {

                    window.location.href = 'medicos.html';

                }, 1000);

            } else {

                mensagem.style.color = 'red';

                botao.disabled = false;
            }

        } catch (erro) {

            console.error('Erro inesperado:', erro);

            mensagem.textContent =
                'Ocorreu um erro inesperado ao salvar o médico.';

            mensagem.style.color = 'red';

            botao.disabled = false;
        }

    });
}


// ==================================================
// 20. INICIALIZAÇÃO DO MÓDULO
// ==================================================

document.addEventListener('DOMContentLoaded', async () => {

    // Verifica se existe usuário autenticado.
    usuarioAtual = await exigirAutenticacao();

    if (!usuarioAtual) return;


    // Permite somente administrador e recepcionista.
    if (!exigirPerfil(usuarioAtual, PERFIS_PERMITIDOS)) {
        return;
    }


    // Configura o cabeçalho.
    configurarUsuario(usuarioAtual);

    // Configura os elementos conforme o perfil.
    configurarPermissoes();


    // Identifica se estamos na página de cadastro/edição.
    const formulario = document.getElementById('formMedico');

    if (formulario) {

        await configurarFormulario();

    } else {

        // Página de listagem.
        await carregarFiltrosEspecialidades();

        configurarEventosListagem();

        await carregarMedicos();

        await carregarIndicadores();
    }

});
