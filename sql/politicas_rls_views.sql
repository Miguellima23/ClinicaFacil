-- ============================================================
-- CLINICA FACIL
-- ARQUIVO: politicas_views.sql
-- DESCRICAO: Controle de acesso as Views de relatorios
-- ============================================================

-- IMPORTANTE:
-- As seis Views devem estar configuradas com:
-- security_invoker = true
--
-- A RLS das tabelas de origem continua sendo aplicada.
--
-- Todos os usuarios autenticados utilizam o papel
-- PostgreSQL authenticated. A diferenciacao dos perfis
-- e realizada pelas funcoes auxiliares e politicas RLS.


-- ============================================================
-- 1. REVOGAR ACESSO DE USUARIOS NAO AUTENTICADOS
-- ============================================================

-- Impede que visitantes anonimos consultem os relatorios.

REVOKE ALL PRIVILEGES ON TABLE
    public.vw_dashboard_resumo,
    public.vw_consultas_por_medico,
    public.vw_consultas_por_especialidade,
    public.vw_consultas_por_status,
    public.vw_historico_pacientes,
    public.vw_evolucao_mensal
FROM PUBLIC, anon;


-- ============================================================
-- 2. CONCEDER PERMISSAO DE CONSULTA AOS AUTENTICADOS
-- ============================================================

-- Os usuarios autenticados podem executar SELECT nas Views.
--
-- A RLS das tabelas de origem e o filtro da View de historico
-- determinam quais informacoes cada perfil pode visualizar.

GRANT SELECT ON TABLE
    public.vw_dashboard_resumo,
    public.vw_consultas_por_medico,
    public.vw_consultas_por_especialidade,
    public.vw_consultas_por_status,
    public.vw_evolucao_mensal
TO authenticated;


-- ============================================================
-- 3. PERMISSAO ESPECIFICA PARA O HISTORICO DOS PACIENTES
-- ============================================================

-- A View possui filtro interno que permite somente
-- administrador e medico.
--
-- A RLS das tabelas limita os registros de cada medico.

GRANT SELECT ON TABLE
    public.vw_historico_pacientes
TO authenticated;


-- ============================================================
-- 4. GARANTIR QUE AS VIEWS UTILIZEM SECURITY INVOKER
-- ============================================================

ALTER VIEW public.vw_dashboard_resumo
SET (security_invoker = true);

ALTER VIEW public.vw_consultas_por_medico
SET (security_invoker = true);

ALTER VIEW public.vw_consultas_por_especialidade
SET (security_invoker = true);

ALTER VIEW public.vw_consultas_por_status
SET (security_invoker = true);

ALTER VIEW public.vw_historico_pacientes
SET (security_invoker = true);

ALTER VIEW public.vw_evolucao_mensal
SET (security_invoker = true);


-- ============================================================
-- 5. COMENTARIOS EXPLICATIVOS
-- ============================================================

COMMENT ON VIEW public.vw_dashboard_resumo IS
'Dashboard geral. Os totais respeitam as politicas RLS das tabelas.';

COMMENT ON VIEW public.vw_consultas_por_medico IS
'Quantidade de consultas por medico, respeitando as politicas RLS.';

COMMENT ON VIEW public.vw_consultas_por_especialidade IS
'Indicadores de consultas agrupados por especialidade, respeitando RLS.';

COMMENT ON VIEW public.vw_consultas_por_status IS
'Quantidade de consultas agrupadas por status, respeitando RLS.';

COMMENT ON VIEW public.vw_historico_pacientes IS
'Historico detalhado restrito aos perfis administrador e medico, respeitando RLS.';

COMMENT ON VIEW public.vw_evolucao_mensal IS
'Evolucao mensal das consultas, respeitando as politicas RLS.';


-- ============================================================
-- FIM DAS PERMISSOES DAS VIEWS
-- ============================================================
