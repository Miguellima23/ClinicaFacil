
import { supabase } from './supabase.js';

// ==================================================
// 1. REALIZAR LOGIN
// ==================================================

export async function entrar(email, senha) {

    if (!email || !email.trim() || !senha) {
        return {
            ok: false,
            mensagem: 'Preencha o e-mail e a senha.'
        };
    }

    // Autentica o usuario no Supabase Auth
    const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: senha
    });

    if (error) {
        console.error('Erro ao fazer login:', error.message);

        return {
            ok: false,
            mensagem: 'E-mail ou senha inválidos.'
        };
    }

    // Busca o perfil correspondente ao UUID autenticado
    const perfil = await obterPerfilUsuario(data.user.id);

    // Impede acesso de usuarios sem perfil cadastrado
    if (!perfil) {

        await supabase.auth.signOut();

        return {
            ok: false,
            mensagem: 'Usuário sem perfil cadastrado. Procure o administrador.'
        };
    }

    return {
        ok: true,
        user: data.user,
        perfil: perfil
    };
}


// ==================================================
// 2. ENCERRAR SESSAO
// ==================================================

export async function sair() {

    const { error } = await supabase.auth.signOut();

    if (error) {
        console.error('Erro ao sair:', error.message);
        return false;
    }

    window.location.href = 'login.html';

    return true;
}


// ==================================================
// 3. OBTER USUARIO AUTENTICADO
// ==================================================

export async function obterUsuarioAtual() {

    // getUser consulta o servidor Auth para validar o usuario
    const { data, error } = await supabase.auth.getUser();

    if (error || !data?.user) {
        return null;
    }

    return data.user;
}


// ==================================================
// 4. OBTER PERFIL DO USUARIO
// ==================================================

export async function obterPerfilUsuario(userId) {

    if (!userId) {
        return null;
    }

    const { data, error } = await supabase
        .from('usuarios')
        .select('id, nome, email, perfil')
        .eq('id', userId)
        .single();

    if (error) {
        console.error('Erro ao buscar perfil:', error.message);
        return null;
    }

    return data;
}


// ==================================================
// 5. VALIDAR SESSAO E PERFIL
// ==================================================

export async function exigirAutenticacao() {

    const usuario = await obterUsuarioAtual();

    // Sem usuario autenticado, retorna para o login
    if (!usuario) {
        window.location.href = 'login.html';
        return null;
    }

    // Busca o perfil cadastrado no banco
    const perfil = await obterPerfilUsuario(usuario.id);

    if (!perfil) {

        // Encerra a sessao se o perfil nao existir
        await supabase.auth.signOut();

        window.location.href = 'login.html';

        return null;
    }

    return {
        id: usuario.id,
        email: usuario.email,
        nome: perfil.nome,
        perfil: perfil.perfil
    };
}


// ==================================================
// 6. VERIFICAR PERMISSAO DE NAVEGACAO
// ==================================================

export function exigirPerfil(usuario, perfisPermitidos) {

    if (!usuario || !perfisPermitidos.includes(usuario.perfil)) {

        alert('Você não possui permissão para acessar esta página.');

        window.location.href = 'index.html';

        return false;
    }

    return true;
}


// ==================================================
// 7. CONFIGURAR MENU CONFORME O PERFIL
// ==================================================

export function configurarMenu(perfil) {

    const links = document.querySelectorAll('[data-perfis]');

    links.forEach((link) => {

        const perfisPermitidos = link.dataset.perfis
            .split(',')
            .map((item) => item.trim());

        // Exibe somente os links permitidos para o perfil
        link.hidden = !perfisPermitidos.includes(perfil);

    });
}


// ==================================================
// 8. CONFIGURAR FORMULARIO DE LOGIN
// ==================================================

const formularioLogin = document.querySelector('#formLogin');

if (formularioLogin) {

    const mensagemLogin = document.querySelector('#mensagemLogin');
    const botaoLogin = formularioLogin.querySelector('button[type="submit"]');

    formularioLogin.addEventListener('submit', async (evento) => {

        evento.preventDefault();

        const email = document.querySelector('#email').value;
        const senha = document.querySelector('#senha').value;

        botaoLogin.disabled = true;
        mensagemLogin.textContent = 'Verificando acesso...';

        const resultado = await entrar(email, senha);

        botaoLogin.disabled = false;

        if (resultado.ok) {

            window.location.href = 'index.html';

        } else {

            mensagemLogin.textContent = resultado.mensagem;

        }

    });
}