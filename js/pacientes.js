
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
let pacientes = [];
let pacientesFiltrados = [];

let paginaAtual = 1;
let ordenacaoAtual = 'todos';


// ==================================================
// FUNÇÕES AUXILIARES
// ==================================================

// Limpa o CPF deixando somente números.
function limparCPF(cpf) {
    return (cpf || '').replace(/\D/g, '');
}


// Formata o CPF para exibição.
function formatarCPF(cpf) {
    const numero = limparCPF(cpf);

    if (numero.length !== 11) {
        return cpf || '';
    }

    return numero.replace(
        /^(\d{3})(\d{3})(\d{3})(\d{2})$/,
        '$1.$2.$3-$4'
    );
}


// Protege a inserção de dados no HTML.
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


// Retorna a data local no formato YYYY-MM-DD.
function obterDataLocal() {

    const hoje = new Date();

    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    const dia = String(hoje.getDate()).padStart(2, '0');

    return `${ano}-${mes}-${dia}`;
}


// ==================================================
// 1. VALIDAÇÃO DOS DADOS
// ==================================================

function validarPaciente(dados) {

    const cpfLimpo = limparCPF(dados.cpf);

    if (!dados.nome || !dados.nome.trim()) {
        return 'Preencha o nome completo do paciente.';
    }

    if (dados.nome.trim().length > 120) {
        return 'O nome deve possuir no máximo 120 caracteres.';
    }

    if (!/^\d{11}$/.test(cpfLimpo)) {
        return 'O CPF deve possuir exatamente 11 números.';
    }

    if (!dados.data_nascimento) {
        return 'Informe a data de nascimento.';
    }

    if (dados.data_nascimento > obterDataLocal()) {
        return 'A data de nascimento não pode ser no futuro.';
    }

    if (!dados.telefone || !dados.telefone.trim()) {
        return 'Informe o telefone do paciente.';
    }

    if (dados.telefone.trim().length > 20) {
        return 'O telefone deve possuir no máximo 20 caracteres.';
    }

    if (dados.email && dados.email.trim().length > 150) {
        return 'O e-mail deve possuir no máximo 150 caracteres.';
    }

    return null;
}


// ==================================================
// 2. MONTAR DADOS PARA O BANCO
// ==================================================

function montarDadosPaciente(dados) {

    return {
        nome: dados.nome.trim(),
        cpf: limparCPF(dados.cpf),
        data_nascimento: dados.data_nascimento,
        telefone: dados.telefone.trim(),
        email: dados.email ? dados.email.trim() : null
    };
}


// ==================================================
// 3. CADASTRAR PACIENTE
// ==================================================

export async function cadastrarPaciente(dados) {

    if (!usuarioAtual ||
        !PERFIS_PERMITIDOS.includes(usuarioAtual.perfil)) {

        return {
            ok: false,
            mensagem: 'Você não possui permissão para cadastrar pacientes.'
        };
    }

    const erroValidacao = validarPaciente(dados);

    if (erroValidacao) {
        return {
            ok: false,
            mensagem: erroValidacao
        };
    }

    const payload = montarDadosPaciente(dados);

    const { error } = await supabase
        .from('pacientes')
        .insert(payload);

    if (error) {

        console.error('Erro ao cadastrar paciente:', error);

        if (error.code === '23505') {
            return {
                ok: false,
                mensagem: 'Já existe um paciente cadastrado com esse CPF.'
            };
        }

        return {
            ok: false,
            mensagem: 'Não foi possível cadastrar o paciente. Verifique suas permissões ou tente novamente.'
        };
    }

    return {
        ok: true,
        mensagem: 'Paciente cadastrado com sucesso!'
    };
}


// ==================================================
// 4. LISTAR PACIENTES
// ==================================================

export async function listarPacientes() {

    const { data, error } = await supabase
        .from('pacientes')
        .select('id, nome, cpf, data_nascimento, telefone, email, criado_em')
        .order('nome', { ascending: true });

    if (error) {

        console.error('Erro ao listar pacientes:', error);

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
// 5. EDITAR PACIENTE
// ==================================================

export async function editarPaciente(id, dados) {

    if (!usuarioAtual || usuarioAtual.perfil !== 'administrador') {

        return {
            ok: false,
            mensagem: 'Somente administradores podem editar pacientes.'
        };
    }

    const erroValidacao = validarPaciente(dados);

    if (erroValidacao) {
        return {
            ok: false,
            mensagem: erroValidacao
        };
    }

    const payload = montarDadosPaciente(dados);

    const { error } = await supabase
        .from('pacientes')
        .update(payload)
        .eq('id', id);

    if (error) {

        console.error('Erro ao editar paciente:', error);

        if (error.code === '23505') {
            return {
                ok: false,
                mensagem: 'Já existe outro paciente com esse CPF.'
            };
        }

        return {
            ok: false,
            mensagem: 'Não foi possível atualizar o paciente. Verifique suas permissões.'
        };
    }

    return {
        ok: true,
        mensagem: 'Paciente atualizado com sucesso!'
    };
}


// ==================================================
// 6. EXCLUIR PACIENTE
// ==================================================

export async function excluirPaciente(id) {

    if (!usuarioAtual || usuarioAtual.perfil !== 'administrador') {

        return {
            ok: false,
            mensagem: 'Somente administradores podem excluir pacientes.'
        };
    }

    const { error } = await supabase
        .from('pacientes')
        .delete()
        .eq('id', id);

    if (error) {

        console.error('Erro ao excluir paciente:', error);

        if (error.code === '23503') {
            return {
                ok: false,
                mensagem: 'Este paciente possui consultas vinculadas e não pode ser excluído.'
            };
        }

        return {
            ok: false,
            mensagem: 'Não foi possível excluir o paciente. Verifique suas permissões.'
        };
    }

    return {
        ok: true,
        mensagem: 'Paciente excluído com sucesso!'
    };
}


// ==================================================
// 7. EXIBIR INFORMAÇÕES DO USUÁRIO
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
// 8. CARREGAR INDICADORES
// ==================================================

async function carregarIndicadores() {

    const totalPacientes = document.getElementById('totalPacientes');
    const novosPacientes = document.getElementById('novosPacientes');
    const consultasHoje = document.getElementById('consultasHoje');

    // Total de pacientes visíveis para o usuário pela RLS.
    if (totalPacientes) {

        const { count, error } = await supabase
            .from('pacientes')
            .select('id', {
                count: 'exact',
                head: true
            });

        if (error) {

            console.error('Erro ao contar pacientes:', error.message);
            totalPacientes.textContent = '—';

        } else {

            totalPacientes.textContent = count ?? 0;

        }
    }


    // Pacientes cadastrados no mês atual.
    if (novosPacientes) {

        const agora = new Date();

        const inicioMes = new Date(
            agora.getFullYear(),
            agora.getMonth(),
            1
        );

        const { count, error } = await supabase
            .from('pacientes')
            .select('id', {
                count: 'exact',
                head: true
            })
            .gte('criado_em', inicioMes.toISOString());

        if (error) {

            console.error('Erro ao contar novos pacientes:', error.message);
            novosPacientes.textContent = '—';

        } else {

            novosPacientes.textContent = count ?? 0;

        }
    }


    // Consultas não canceladas do dia.
    if (consultasHoje) {

        const agora = new Date();

        const inicioDia = new Date(
            agora.getFullYear(),
            agora.getMonth(),
            agora.getDate()
        );

        const fimDia = new Date(
            agora.getFullYear(),
            agora.getMonth(),
            agora.getDate() + 1
        );

        const { count, error } = await supabase
            .from('consultas')
            .select('id', {
                count: 'exact',
                head: true
            })
            .gte('data_hora', inicioDia.toISOString())
            .lt('data_hora', fimDia.toISOString())
            .neq('status', 'Cancelada');

        if (error) {

            console.error('Erro ao contar consultas:', error.message);
            consultasHoje.textContent = '—';

        } else {

            consultasHoje.textContent = count ?? 0;

        }
    }
}


// ==================================================
// 9. APLICAR PESQUISA E ORDENAÇÃO
// ==================================================

function aplicarFiltros() {

    const campoPesquisa = document.getElementById('campoPesquisa');

    const termo = campoPesquisa
        ? campoPesquisa.value.trim().toLowerCase()
        : '';

    pacientesFiltrados = pacientes.filter(paciente => {

        const nome = (paciente.nome || '').toLowerCase();
        const cpf = limparCPF(paciente.cpf);
        const telefone = (paciente.telefone || '').toLowerCase();

        return (
            nome.includes(termo) ||
            cpf.includes(limparCPF(termo)) ||
            telefone.includes(termo)
        );
    });


    if (ordenacaoAtual === 'recentes') {

        pacientesFiltrados.sort((a, b) => {

            return new Date(b.criado_em) - new Date(a.criado_em);

        });

    } else if (ordenacaoAtual === 'alfabetica') {

        pacientesFiltrados.sort((a, b) => {

            return a.nome.localeCompare(b.nome, 'pt-BR');

        });
    }

    paginaAtual = 1;

    renderizarTabela();
}


// ==================================================
// 10. RENDERIZAR TABELA
// ==================================================

function renderizarTabela() {

    const tabela = document.getElementById('tabelaPacientes');
    const textoPaginacao = document.getElementById('textoPaginacao');

    if (!tabela) return;

    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;

    const fim = inicio + ITENS_POR_PAGINA;

    const pacientesPagina = pacientesFiltrados.slice(inicio, fim);

    if (pacientesPagina.length === 0) {

        tabela.innerHTML = `
            <tr>
                <td colspan="4">
                    Nenhum paciente encontrado.
                </td>
            </tr>
        `;

    } else {

        tabela.innerHTML = pacientesPagina.map(paciente => {

            const botoesAdmin = usuarioAtual.perfil === 'administrador'
                ? `
                    <button
                        type="button"
                        class="btn-acao editar"
                        data-acao="editar"
                        data-id="${paciente.id}"
                        title="Editar paciente"
                        aria-label="Editar paciente">

                        <i class="fa-solid fa-pen"></i>

                    </button>

                    <button
                        type="button"
                        class="btn-acao excluir"
                        data-acao="excluir"
                        data-id="${paciente.id}"
                        title="Excluir paciente"
                        aria-label="Excluir paciente">

                        <i class="fa-solid fa-trash"></i>

                    </button>
                `
                : '<span>Sem ações disponíveis</span>';


            return `
                <tr>

                    <td>
                        <div class="info-usuario">

                            <div class="avatar">
                                <i class="fa-solid fa-user"></i>
                            </div>

                            <div>
                                <strong>
                                    ${escaparHTML(paciente.nome)}
                                </strong>

                                <span>
                                    ${escaparHTML(paciente.email || 'E-mail não informado')}
                                </span>
                            </div>

                        </div>
                    </td>

                    <td>
                        ${escaparHTML(formatarCPF(paciente.cpf))}
                    </td>

                    <td>
                        ${escaparHTML(paciente.telefone)}
                    </td>

                    <td>
                        <div class="acoes-tabela">
                            ${botoesAdmin}
                        </div>
                    </td>

                </tr>
            `;

        }).join('');
    }


    // Atualiza informações da paginação.
    if (textoPaginacao) {

        const total = pacientesFiltrados.length;

        const primeiro = total === 0 ? 0 : inicio + 1;

        const ultimo = Math.min(fim, total);

        textoPaginacao.textContent =
            `Mostrando ${primeiro}-${ultimo} de ${total} pacientes`;
    }

    renderizarBotoesPaginacao();
}


// ==================================================
// 11. CONTROLES DE PAGINAÇÃO
// ==================================================

function renderizarBotoesPaginacao() {

    const container = document.getElementById('botoesPaginacao');

    if (!container) return;

    const totalPaginas = Math.ceil(
        pacientesFiltrados.length / ITENS_POR_PAGINA
    );

    if (totalPaginas <= 1) {

        container.innerHTML = '';
        return;
    }

    let html = `
        <button type="button"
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
        <button type="button"
                data-pagina="${paginaAtual + 1}"
                ${paginaAtual === totalPaginas ? 'disabled' : ''}>

            <i class="fa-solid fa-chevron-right"></i>

        </button>
    `;

    container.innerHTML = html;
}


// ==================================================
// 12. CARREGAR LISTAGEM
// ==================================================

async function carregarListaPacientes() {

    const tabela = document.getElementById('tabelaPacientes');

    if (tabela) {

        tabela.innerHTML = `
            <tr>
                <td colspan="4">Carregando pacientes...</td>
            </tr>
        `;
    }

    const resultado = await listarPacientes();

    if (resultado.error) {

        if (tabela) {

            tabela.innerHTML = `
                <tr>
                    <td colspan="4">
                        Não foi possível carregar os pacientes.
                        Verifique as permissões de acesso.
                    </td>
                </tr>
            `;
        }

        return;
    }

    pacientes = resultado.data;

    aplicarFiltros();
}


// ==================================================
// 13. CONFIGURAR EVENTOS DA LISTAGEM
// ==================================================

function configurarListagem() {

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


    document.querySelectorAll('[data-ordenacao]').forEach(botao => {

        botao.addEventListener('click', () => {

            ordenacaoAtual = botao.dataset.ordenacao;

            document.querySelectorAll('[data-ordenacao]').forEach(item => {
                item.classList.remove('ativo');
            });

            botao.classList.add('ativo');

            aplicarFiltros();

        });
    });


    const botoesPaginacao = document.getElementById('botoesPaginacao');

    if (botoesPaginacao) {

        botoesPaginacao.addEventListener('click', evento => {

            const botao = evento.target.closest('[data-pagina]');

            if (!botao || botao.disabled) return;

            const novaPagina = Number(botao.dataset.pagina);

            const totalPaginas = Math.ceil(
                pacientesFiltrados.length / ITENS_POR_PAGINA
            );

            if (novaPagina >= 1 && novaPagina <= totalPaginas) {

                paginaAtual = novaPagina;

                renderizarTabela();

            }
        });
    }


    // Eventos de edição e exclusão.
    const tabela = document.getElementById('tabelaPacientes');

    if (tabela) {

        tabela.addEventListener('click', async evento => {

            const botao = evento.target.closest('[data-acao]');

            if (!botao) return;

            const id = botao.dataset.id;

            if (botao.dataset.acao === 'editar') {

                if (usuarioAtual.perfil !== 'administrador') {
                    alert('Somente administradores podem editar pacientes.');
                    return;
                }

                window.location.href = `form_paciente.html?id=${encodeURIComponent(id)}`;
            }


            if (botao.dataset.acao === 'excluir') {

                if (usuarioAtual.perfil !== 'administrador') {
                    alert('Somente administradores podem excluir pacientes.');
                    return;
                }

                const confirmar = confirm(
                    'Deseja realmente excluir este paciente?'
                );

                if (!confirmar) return;

                botao.disabled = true;

                const resultado = await excluirPaciente(id);

                alert(resultado.mensagem);

                if (resultado.ok) {

                    await carregarListaPacientes();
                    await carregarIndicadores();

                } else {

                    botao.disabled = false;

                }
            }

        });
    }
}


// ==================================================
// 14. CARREGAR DADOS DO FORMULÁRIO
// ==================================================

async function carregarPacienteParaEdicao(id) {

    const { data, error } = await supabase
        .from('pacientes')
        .select('id, nome, cpf, data_nascimento, telefone, email')
        .eq('id', id)
        .single();

    if (error) {

        console.error('Erro ao carregar paciente:', error);

        alert('Não foi possível localizar o paciente.');

        window.location.replace('pacientes.html');

        return;
    }

    document.getElementById('nome').value = data.nome;
    document.getElementById('cpf').value = data.cpf;
    document.getElementById('data_nascimento').value = data.data_nascimento;
    document.getElementById('telefone').value = data.telefone;
    document.getElementById('email').value = data.email || '';

    document.getElementById('tituloFormulario').innerHTML =
        '<i class="fa-solid fa-user-pen"></i> Editar Paciente';

    document.getElementById('descricaoFormulario').textContent =
        'Atualize as informações do paciente.';

    document.getElementById('btnSalvarPaciente').innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Atualizar Paciente';
}


// ==================================================
// 15. CONFIGURAR FORMULÁRIO
// ==================================================

async function configurarFormulario() {

    const formulario = document.getElementById('formPaciente');

    if (!formulario) return;

    const parametros = new URLSearchParams(window.location.search);

    const idEdicao = parametros.get('id');

    // A recepcionista pode cadastrar, mas não editar.
    if (idEdicao && usuarioAtual.perfil !== 'administrador') {

        alert('Somente administradores podem editar pacientes.');

        window.location.replace('pacientes.html');

        return;
    }


    // Define a data máxima como hoje.
    const campoData = document.getElementById('data_nascimento');

    campoData.max = obterDataLocal();


    // Carrega os dados quando estiver em modo de edição.
    if (idEdicao) {

        await carregarPacienteParaEdicao(idEdicao);

    }


    formulario.addEventListener('submit', async evento => {

        evento.preventDefault();

        const botao = document.getElementById('btnSalvarPaciente');

        const mensagem = document.getElementById('mensagemFormulario');

        const dados = {

            nome: document.getElementById('nome').value,

            cpf: document.getElementById('cpf').value,

            data_nascimento:
                document.getElementById('data_nascimento').value,

            telefone: document.getElementById('telefone').value,

            email: document.getElementById('email').value

        };


        botao.disabled = true;

        mensagem.textContent = 'Salvando informações...';


        try {

            let resultado;

            if (idEdicao) {

                resultado = await editarPaciente(idEdicao, dados);

            } else {

                resultado = await cadastrarPaciente(dados);

            }


            mensagem.textContent = resultado.mensagem;

            if (resultado.ok) {

                mensagem.style.color = 'green';

                setTimeout(() => {

                    window.location.href = 'pacientes.html';

                }, 1000);

            } else {

                mensagem.style.color = 'red';

                botao.disabled = false;

            }

        } catch (erro) {

            console.error('Erro inesperado:', erro);

            mensagem.textContent =
                'Ocorreu um erro inesperado ao salvar o paciente.';

            mensagem.style.color = 'red';

            botao.disabled = false;

        }

    });
}


// ==================================================
// 16. INICIALIZAÇÃO DO MÓDULO
// ==================================================

document.addEventListener('DOMContentLoaded', async () => {

    // Verifica a sessão.
    usuarioAtual = await exigirAutenticacao();

    if (!usuarioAtual) return;


    // Permite somente administrador e recepcionista.
    if (!exigirPerfil(usuarioAtual, PERFIS_PERMITIDOS)) {
        return;
    }


    // Configura cabeçalho e botão de saída.
    configurarUsuario(usuarioAtual);


    // Verifica qual página está sendo utilizada.
    const formulario = document.getElementById('formPaciente');

    if (formulario) {

        await configurarFormulario();

    } else {

        await carregarIndicadores();

        configurarListagem();

        await carregarListaPacientes();

    }

});
