
import {
    exigirAutenticacao,
    configurarMenu,
    sair
} from './autenticacao.js';

import { supabase } from './supabase.js';


// ==================================================
// CARREGAR INDICADORES DO DASHBOARD
// ==================================================

async function carregarIndicadores(usuario) {

    // Elementos HTML dos indicadores
    const totalPacientes = document.getElementById('totalPacientes');
    const totalMedicos = document.getElementById('totalMedicos');
    const consultasHoje = document.getElementById('consultasHoje');

    // --------------------------------------------------
    // 1. CONTAR PACIENTES
    // --------------------------------------------------

    if (totalPacientes) {

        const { count, error } = await supabase
            .from('pacientes')
            .select('id', {
                count: 'exact',
                head: true
            });

        if (error) {
            console.error('Erro ao consultar pacientes:', error.message);
            totalPacientes.textContent = '—';
        } else {
            totalPacientes.textContent = count ?? 0;
        }
    }

    // --------------------------------------------------
    // 2. CONTAR MÉDICOS
    // --------------------------------------------------

    if (totalMedicos) {

        // A visibilidade do indicador é controlada pelo perfil.
        // A consulta também respeita as políticas RLS.

        const { count, error } = await supabase
            .from('medicos')
            .select('id', {
                count: 'exact',
                head: true
            });

        if (error) {
            console.error('Erro ao consultar médicos:', error.message);
            totalMedicos.textContent = '—';
        } else {
            totalMedicos.textContent = count ?? 0;
        }
    }

    // --------------------------------------------------
    // 3. CONTAR CONSULTAS DO DIA
    // --------------------------------------------------

    if (consultasHoje) {

        // Obtém o início e o final do dia no horário local.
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
            console.error('Erro ao consultar consultas:', error.message);
            consultasHoje.textContent = '—';
        } else {
            consultasHoje.textContent = count ?? 0;
        }
    }
}


// ==================================================
// INICIALIZAÇÃO DA PÁGINA INICIAL
// ==================================================

document.addEventListener('DOMContentLoaded', async () => {

    // Verifica se existe usuário autenticado
    const usuario = await exigirAutenticacao();

    // Interrompe se não houver usuário válido
    if (!usuario) {
        return;
    }


    // ==================================================
    // 1. EXIBIR NOME DO USUÁRIO
    // ==================================================

    const nomeUsuario = document.getElementById('nomeUsuario');

    if (nomeUsuario) {
        nomeUsuario.textContent = `Olá, ${usuario.nome}`;
    }


    // ==================================================
    // 2. EXIBIR PERFIL DO USUÁRIO
    // ==================================================

    const perfilUsuario = document.getElementById('perfilUsuario');

    const nomesPerfis = {
        administrador: 'Administrador',
        recepcionista: 'Recepcionista',
        medico: 'Médico'
    };

    if (perfilUsuario) {

        perfilUsuario.textContent =
            nomesPerfis[usuario.perfil] || usuario.perfil;

    }


    // ==================================================
    // 3. CONFIGURAR MENU CONFORME O PERFIL
    // ==================================================

    configurarMenu(usuario.perfil);


    // ==================================================
    // 4. CONFIGURAR BOTÃO DE SAÍDA
    // ==================================================

    const btnSair = document.getElementById('btnSair');

    if (btnSair) {

        btnSair.addEventListener('click', async () => {

            btnSair.disabled = true;

            const sucesso = await sair();

            if (!sucesso) {
                btnSair.disabled = false;
            }

        });

    }

    // ==================================================
    // 5. CARREGAR INDICADORES DO DASHBOARD
    // ==================================================

    await carregarIndicadores(usuario);

});
