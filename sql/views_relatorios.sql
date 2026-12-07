
-- =====================================================
-- CLINICA FACIL
-- ARQUIVO: views_relatorios.sql
-- DESCRICAO: Views para o Dashboard e historicos
-- =====================================================


-- 1. RESUMO GERAL DO DASHBOARD

CREATE OR REPLACE VIEW public.vw_dashboard_resumo
WITH (security_invoker = true)
AS
SELECT
    (SELECT COUNT(*) FROM public.pacientes)
        AS total_pacientes,

    (SELECT COUNT(*) FROM public.medicos)
        AS total_medicos,

    (SELECT COUNT(*) FROM public.consultas)
        AS total_consultas,

    (SELECT COUNT(*) FROM public.consultas
     WHERE status = 'Agendada')
        AS consultas_agendadas,

    (SELECT COUNT(*) FROM public.consultas
     WHERE status = 'Realizada')
        AS consultas_realizadas,

    (SELECT COUNT(*) FROM public.consultas
     WHERE status = 'Cancelada')
        AS consultas_canceladas;


-- 2. CONSULTAS POR MEDICO

CREATE OR REPLACE VIEW public.vw_consultas_por_medico
WITH (security_invoker = true)
AS
SELECT
    m.id AS medico_id,
    m.nome AS medico,
    e.nome AS especialidade,

    COUNT(c.id) AS total_consultas,

    COUNT(c.id) FILTER (
        WHERE c.status = 'Realizada'
    ) AS realizadas,

    COUNT(c.id) FILTER (
        WHERE c.status = 'Agendada'
    ) AS agendadas,

    COUNT(c.id) FILTER (
        WHERE c.status = 'Cancelada'
    ) AS canceladas

FROM public.medicos m

INNER JOIN public.especialidades e
    ON m.especialidade_id = e.id

LEFT JOIN public.consultas c
    ON m.id = c.medico_id

GROUP BY m.id, m.nome, e.nome;


-- 3. CONSULTAS POR ESPECIALIDADE

CREATE OR REPLACE VIEW public.vw_consultas_por_especialidade
WITH (security_invoker = true)
AS
SELECT
    e.id AS especialidade_id,
    e.nome AS especialidade,

    COUNT(DISTINCT m.id) AS total_medicos,
    COUNT(c.id) AS total_consultas,

    COUNT(c.id) FILTER (
        WHERE c.status = 'Realizada'
    ) AS realizadas

FROM public.especialidades e

LEFT JOIN public.medicos m
    ON e.id = m.especialidade_id

LEFT JOIN public.consultas c
    ON m.id = c.medico_id

GROUP BY e.id, e.nome;


-- 4. CONSULTAS POR STATUS

CREATE OR REPLACE VIEW public.vw_consultas_por_status
WITH (security_invoker = true)
AS
SELECT
    status,
    COUNT(*) AS quantidade

FROM public.consultas

GROUP BY status;


-- 5. HISTORICO DOS PACIENTES

CREATE OR REPLACE VIEW public.vw_historico_pacientes
WITH (security_invoker = true)
AS

SELECT
    p.id AS paciente_id,
    p.nome AS paciente,

    c.id AS consulta_id,
    c.data_hora,
    c.status,
    c.motivo,

    m.nome AS medico,
    e.nome AS especialidade,

    a.id AS atendimento_id,
    a.data_atendimento

FROM public.pacientes p

INNER JOIN public.consultas c
    ON p.id = c.paciente_id

INNER JOIN public.medicos m
    ON c.medico_id = m.id

INNER JOIN public.especialidades e
    ON m.especialidade_id = e.id

LEFT JOIN public.atendimentos a
    ON c.id = a.consulta_id

-- Somente administrador e medico podem consultar
-- o historico detalhado dos pacientes.
WHERE (
    SELECT public.usuario_perfil_atual()
) IN ('administrador', 'medico');



-- 6. EVOLUCAO MENSAL DAS CONSULTAS

CREATE OR REPLACE VIEW public.vw_evolucao_mensal
WITH (security_invoker = true)
AS
SELECT
    DATE_TRUNC('month', data_hora) AS mes,

    COUNT(*) AS total_consultas,

    COUNT(*) FILTER (
        WHERE status = 'Realizada'
    ) AS realizadas,

    COUNT(*) FILTER (
        WHERE status = 'Agendada'
    ) AS agendadas,

    COUNT(*) FILTER (
        WHERE status = 'Cancelada'
    ) AS canceladas

FROM public.consultas

GROUP BY DATE_TRUNC('month', data_hora);


-- =====================================================
-- FIM DAS VIEWS DO CLINICA FACIL
-- =====================================================
