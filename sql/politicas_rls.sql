
-- ============================================================
-- CLINICA FACIL
-- FUNCOES AUXILIARES E POLITICAS DE SEGURANCA (RLS)
-- ============================================================

-- IMPORTANTE:
-- Este script considera que as seis tabelas ja existem:
-- usuarios, pacientes, especialidades, medicos,
-- consultas e atendimentos.
--
-- Os perfis permitidos sao:
-- administrador, recepcionista e medico.


-- ============================================================
-- 1. FUNCAO: IDENTIFICAR O PERFIL DO USUARIO AUTENTICADO
-- ============================================================

-- SECURITY DEFINER permite consultar usuarios sem provocar
-- recursao nas politicas RLS da propria tabela usuarios.
--
-- O search_path fixo e os nomes qualificados reduzem riscos
-- de alteracao maliciosa de objetos utilizados pela funcao.

CREATE OR REPLACE FUNCTION public.usuario_perfil_atual()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
SET row_security = off
AS $$
    SELECT u.perfil
    FROM public.usuarios AS u
    WHERE u.id = (SELECT auth.uid())
    LIMIT 1;
$$;


-- ============================================================
-- 2. FUNCAO: IDENTIFICAR O ID DO MEDICO LOGADO
-- ============================================================

-- Relaciona o UUID do usuario autenticado ao registro
-- correspondente na tabela medicos.

CREATE OR REPLACE FUNCTION public.medico_id_atual()
RETURNS BIGINT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
SET row_security = off
AS $$
    SELECT m.id
    FROM public.medicos AS m
    WHERE m.usuario_id = (SELECT auth.uid())
    LIMIT 1;
$$;


-- Permite que usuarios autenticados executem as funcoes.
-- Usuarios anonimos nao recebem permissao.

REVOKE ALL ON FUNCTION public.usuario_perfil_atual() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.medico_id_atual() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.usuario_perfil_atual()
TO authenticated;

GRANT EXECUTE ON FUNCTION public.medico_id_atual()
TO authenticated;


-- ============================================================
-- 3. HABILITAR RLS NAS SEIS TABELAS
-- ============================================================

ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pacientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.especialidades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.atendimentos ENABLE ROW LEVEL SECURITY;


-- ============================================================
-- 4. PERMISSOES DA API (GRANTS)
-- ============================================================

-- Remove permissoes anteriores dos papeis utilizados pelo
-- cliente. As permissoes serao concedidas novamente abaixo.
-- As politicas RLS continuarao controlando as linhas acessiveis.

REVOKE ALL ON TABLE
    public.usuarios,
    public.pacientes,
    public.especialidades,
    public.medicos,
    public.consultas,
    public.atendimentos
FROM anon, authenticated;

-- Nenhuma tabela fica acessivel para visitantes anonimos.
-- Usuarios autenticados recebem privilegios de operacao;
-- a RLS determina quais registros podem ser acessados.

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
    public.usuarios,
    public.pacientes,
    public.especialidades,
    public.medicos,
    public.consultas,
    public.atendimentos
TO authenticated;

-- Permissoes para utilizar as sequencias das colunas
-- de identidade (BIGINT GENERATED AS IDENTITY).

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public
TO authenticated;


-- ============================================================
-- 5. REMOVER POLITICAS ANTERIORES DESTE SCRIPT
-- ============================================================

-- Permite executar novamente esta parte do script sem
-- acumular politicas duplicadas com os mesmos nomes.

DROP POLICY IF EXISTS usuarios_select
ON public.usuarios;

DROP POLICY IF EXISTS usuarios_insert
ON public.usuarios;

DROP POLICY IF EXISTS usuarios_update
ON public.usuarios;

DROP POLICY IF EXISTS usuarios_delete
ON public.usuarios;


DROP POLICY IF EXISTS pacientes_select
ON public.pacientes;

DROP POLICY IF EXISTS pacientes_insert
ON public.pacientes;

DROP POLICY IF EXISTS pacientes_update
ON public.pacientes;

DROP POLICY IF EXISTS pacientes_delete
ON public.pacientes;


DROP POLICY IF EXISTS especialidades_select
ON public.especialidades;

DROP POLICY IF EXISTS especialidades_insert
ON public.especialidades;

DROP POLICY IF EXISTS especialidades_update
ON public.especialidades;

DROP POLICY IF EXISTS especialidades_delete
ON public.especialidades;


DROP POLICY IF EXISTS medicos_select
ON public.medicos;

DROP POLICY IF EXISTS medicos_insert
ON public.medicos;

DROP POLICY IF EXISTS medicos_update
ON public.medicos;

DROP POLICY IF EXISTS medicos_delete
ON public.medicos;


DROP POLICY IF EXISTS consultas_select
ON public.consultas;

DROP POLICY IF EXISTS consultas_insert
ON public.consultas;

DROP POLICY IF EXISTS consultas_update
ON public.consultas;

DROP POLICY IF EXISTS consultas_delete
ON public.consultas;


DROP POLICY IF EXISTS atendimentos_select
ON public.atendimentos;

DROP POLICY IF EXISTS atendimentos_insert
ON public.atendimentos;

DROP POLICY IF EXISTS atendimentos_update
ON public.atendimentos;

DROP POLICY IF EXISTS atendimentos_delete
ON public.atendimentos;


-- ============================================================
-- 6. POLITICAS DA TABELA USUARIOS
-- ============================================================

-- SELECT:
-- Administrador consulta todos os usuarios.
-- Os demais consultam somente o proprio registro.

CREATE POLICY usuarios_select
ON public.usuarios
FOR SELECT
TO authenticated
USING (
    id = (SELECT auth.uid())
    OR (SELECT public.usuario_perfil_atual()) = 'administrador'
);

-- INSERT:
-- Somente administrador pode cadastrar perfis.

CREATE POLICY usuarios_insert
ON public.usuarios
FOR INSERT
TO authenticated
WITH CHECK (
    (SELECT public.usuario_perfil_atual()) = 'administrador'
);

-- UPDATE:
-- Somente administrador pode alterar registros de usuarios.
-- Isso impede que um usuario altere seu proprio perfil.

CREATE POLICY usuarios_update
ON public.usuarios
FOR UPDATE
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual()) = 'administrador'
)
WITH CHECK (
    (SELECT public.usuario_perfil_atual()) = 'administrador'
);

-- DELETE:
-- Somente administrador pode excluir registros.

CREATE POLICY usuarios_delete
ON public.usuarios
FOR DELETE
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual()) = 'administrador'
);


-- ============================================================
-- 7. POLITICAS DA TABELA PACIENTES
-- ============================================================

-- SELECT:
-- Administrador e recepcionista consultam todos.
-- Medico consulta pacientes que possuem consultas vinculadas
-- ao seu cadastro profissional.

CREATE POLICY pacientes_select
ON public.pacientes
FOR SELECT
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual())
        IN ('administrador', 'recepcionista')

    OR EXISTS (
        SELECT 1
        FROM public.consultas AS c
        WHERE c.paciente_id = pacientes.id
          AND c.medico_id = (SELECT public.medico_id_atual())
    )
);

-- INSERT: administrador e recepcionista.

CREATE POLICY pacientes_insert
ON public.pacientes
FOR INSERT
TO authenticated
WITH CHECK (
    (SELECT public.usuario_perfil_atual())
        IN ('administrador', 'recepcionista')
);

-- UPDATE: administrador e recepcionista.

CREATE POLICY pacientes_update
ON public.pacientes
FOR UPDATE
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual())
        IN ('administrador', 'recepcionista')
)
WITH CHECK (
    (SELECT public.usuario_perfil_atual())
        IN ('administrador', 'recepcionista')
);

-- DELETE: somente administrador.

CREATE POLICY pacientes_delete
ON public.pacientes
FOR DELETE
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual()) = 'administrador'
);


-- ============================================================
-- 8. POLITICAS DA TABELA ESPECIALIDADES
-- ============================================================

-- Todos os usuarios autenticados podem consultar especialidades.

CREATE POLICY especialidades_select
ON public.especialidades
FOR SELECT
TO authenticated
USING (true);

-- Somente administrador pode cadastrar, alterar ou excluir.

CREATE POLICY especialidades_insert
ON public.especialidades
FOR INSERT
TO authenticated
WITH CHECK (
    (SELECT public.usuario_perfil_atual()) = 'administrador'
);

CREATE POLICY especialidades_update
ON public.especialidades
FOR UPDATE
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual()) = 'administrador'
)
WITH CHECK (
    (SELECT public.usuario_perfil_atual()) = 'administrador'
);

CREATE POLICY especialidades_delete
ON public.especialidades
FOR DELETE
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual()) = 'administrador'
);


-- ============================================================
-- 9. POLITICAS DA TABELA MEDICOS
-- ============================================================

-- SELECT:
-- Administrador e recepcionista consultam todos.
-- Medico consulta somente seu proprio cadastro.

CREATE POLICY medicos_select
ON public.medicos
FOR SELECT
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual())
        IN ('administrador', 'recepcionista')

    OR usuario_id = (SELECT auth.uid())
);

-- INSERT: administrador e recepcionista.

CREATE POLICY medicos_insert
ON public.medicos
FOR INSERT
TO authenticated
WITH CHECK (
    (SELECT public.usuario_perfil_atual())
        IN ('administrador', 'recepcionista')
);

-- UPDATE: administrador e recepcionista.

CREATE POLICY medicos_update
ON public.medicos
FOR UPDATE
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual())
        IN ('administrador', 'recepcionista')
)
WITH CHECK (
    (SELECT public.usuario_perfil_atual())
        IN ('administrador', 'recepcionista')
);

-- DELETE: somente administrador.

CREATE POLICY medicos_delete
ON public.medicos
FOR DELETE
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual()) = 'administrador'
);


-- ============================================================
-- 10. POLITICAS DA TABELA CONSULTAS
-- ============================================================

-- SELECT:
-- Administrador e recepcionista consultam todas.
-- Medico consulta somente as consultas vinculadas a ele.

CREATE POLICY consultas_select
ON public.consultas
FOR SELECT
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual())
        IN ('administrador', 'recepcionista')

    OR medico_id = (SELECT public.medico_id_atual())
);

-- INSERT: administrador e recepcionista.

CREATE POLICY consultas_insert
ON public.consultas
FOR INSERT
TO authenticated
WITH CHECK (
    (SELECT public.usuario_perfil_atual())
        IN ('administrador', 'recepcionista')
);

-- UPDATE: administrador e recepcionista.
-- O medico nao altera horario, paciente ou profissional.

CREATE POLICY consultas_update
ON public.consultas
FOR UPDATE
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual())
        IN ('administrador', 'recepcionista')
)
WITH CHECK (
    (SELECT public.usuario_perfil_atual())
        IN ('administrador', 'recepcionista')
);

-- DELETE: somente administrador.
-- Preferencialmente, a recepcao deve cancelar atualizando status.

CREATE POLICY consultas_delete
ON public.consultas
FOR DELETE
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual()) = 'administrador'
);


-- ============================================================
-- 11. POLITICAS DA TABELA ATENDIMENTOS
-- ============================================================

-- SELECT:
-- Administrador consulta todos.
-- Medico consulta atendimentos de suas proprias consultas.
-- Recepcionista nao visualiza observacoes clinicas.

CREATE POLICY atendimentos_select
ON public.atendimentos
FOR SELECT
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual()) = 'administrador'

    OR EXISTS (
        SELECT 1
        FROM public.consultas AS c
        WHERE c.id = atendimentos.consulta_id
          AND c.medico_id = (SELECT public.medico_id_atual())
    )
);

-- INSERT:
-- Administrador pode inserir.
-- Medico pode inserir somente em consulta propria,
-- registrando seu proprio UUID em registrado_por.

CREATE POLICY atendimentos_insert
ON public.atendimentos
FOR INSERT
TO authenticated
WITH CHECK (
    (
        (SELECT public.usuario_perfil_atual()) = 'administrador'
    )
    OR
    (
        (SELECT public.usuario_perfil_atual()) = 'medico'
        AND registrado_por = (SELECT auth.uid())
        AND EXISTS (
            SELECT 1
            FROM public.consultas AS c
            WHERE c.id = atendimentos.consulta_id
              AND c.medico_id = (SELECT public.medico_id_atual())
              AND c.status = 'Realizada'
        )
    )
);

-- UPDATE:
-- Administrador pode alterar qualquer atendimento.
-- Medico pode alterar atendimento de consulta propria.

CREATE POLICY atendimentos_update
ON public.atendimentos
FOR UPDATE
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual()) = 'administrador'

    OR EXISTS (
        SELECT 1
        FROM public.consultas AS c
        WHERE c.id = atendimentos.consulta_id
          AND c.medico_id = (SELECT public.medico_id_atual())
          AND (SELECT public.usuario_perfil_atual()) = 'medico'
    )
)
WITH CHECK (
    (SELECT public.usuario_perfil_atual()) = 'administrador'

    OR EXISTS (
        SELECT 1
        FROM public.consultas AS c
        WHERE c.id = atendimentos.consulta_id
          AND c.medico_id = (SELECT public.medico_id_atual())
          AND (SELECT public.usuario_perfil_atual()) = 'medico'
    )
);

-- DELETE: somente administrador.

CREATE POLICY atendimentos_delete
ON public.atendimentos
FOR DELETE
TO authenticated
USING (
    (SELECT public.usuario_perfil_atual()) = 'administrador'
);


-- ============================================================
-- FIM DAS POLITICAS RLS
-- ============================================================
