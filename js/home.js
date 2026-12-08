
import {
    exigirAutenticacao,
    configurarMenu,
    sair
} from './autenticacao.js';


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

});
