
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

    try {

        // Autentica o usuário pelo Supabase Auth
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

        // Consulta o perfil vinculado ao UUID autenticado
        const perfil = await obterPerfilUsuario(data.user.id);

        // Impede o acesso de usuários sem perfil cadastrado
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

    } catch (erro) {

        console.error('Erro inesperado no login:', erro);

        return {
            ok: false,
            mensagem: 'Não foi possível realizar o login. Tente novamente.'
        };
    }
}


// ==================================================
// 2. ENCERRAR SESSÃO
// ==================================================

export async function sair() {

    const { error } = await supabase.auth.signOut();

    if (error) {
        console.error('Erro ao sair:', error.message);
        return false;
    }

    window.location.replace('login.html');

    return true;
}


// ==================================================
// 3. OBTER USUÁRIO AUTENTICADO
// ==================================================

export async function obterUsuarioAtual() {

    // getUser valida o usuário no servidor de autenticação
    const { data, error } = await supabase.auth.getUser();

    if (error || !data?.user) {
        return null;
    }

    return data.user;
}


// ==================================================
// 4. OBTER PERFIL DO USUÁRIO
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
// 5. VALIDAR SESSÃO E PERFIL
// ==================================================

export async function exigirAutenticacao() {

    const usuario = await obterUsuarioAtual();

    // Sem usuário autenticado, retorna para o login
    if (!usuario) {

        window.location.replace('login.html');

        return null;
    }

    // Consulta o perfil cadastrado no banco
    const perfil = await obterPerfilUsuario(usuario.id);

    if (!perfil) {

        // Encerra a sessão se o perfil não existir
        await supabase.auth.signOut();

        window.location.replace('login.html');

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
// 6. VERIFICAR PERMISSÃO DE NAVEGAÇÃO
// ==================================================

export function exigirPerfil(usuario, perfisPermitidos) {

    if (
        !usuario ||
        !Array.isArray(perfisPermitidos) ||
        !perfisPermitidos.includes(usuario.perfil)
    ) {

        alert('Você não possui permissão para acessar esta página.');

        window.location.replace('index.html');

        return false;
    }

    return true;
}


// ==================================================
// 7. CONFIGURAR MENU CONFORME O PERFIL
// ==================================================

export function configurarMenu(perfil) {

    const links = document.querySelectorAll('[data-perfis]');

    // Normaliza o perfil recebido do banco
    const perfilAtual = String(perfil || '')
        .trim()
        .toLowerCase();

    links.forEach((link) => {

        const perfisPermitidos = (link.dataset.perfis || '')
            .split(',')
            .map((item) => item.trim().toLowerCase())
            .filter(Boolean);

        // Exibe somente os links permitidos
        const permitido = perfisPermitidos.includes(perfilAtual);

        link.hidden = !permitido;

        // Mantém o estado de acessibilidade coerente
        link.setAttribute('aria-hidden', String(!permitido));

    });
}

// ==================================================
// 8. CONFIGURAR FORMULÁRIO DE LOGIN
// ==================================================

const formularioLogin = document.querySelector('#formLogin');

if (formularioLogin) {

    const mensagemLogin = document.querySelector('#mensagemLogin');

    const botaoLogin = formularioLogin.querySelector(
        'button[type="submit"]'
    );

    formularioLogin.addEventListener('submit', async (evento) => {

        evento.preventDefault();

        const email = document.querySelector('#email').value;
        const senha = document.querySelector('#senha').value;

        botaoLogin.disabled = true;

        mensagemLogin.textContent = 'Verificando acesso...';

        try {

            const resultado = await entrar(email, senha);

            if (resultado.ok) {

                window.location.replace('index.html');

            } else {

                mensagemLogin.textContent = resultado.mensagem;

            }

        } finally {

            botaoLogin.disabled = false;

        }

    });
}
