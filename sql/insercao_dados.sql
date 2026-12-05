-- =====================================================
-- 1. INSERCAO DE USUARIOS
-- Os UUIDs sao obtidos do Supabase Auth.
-- =====================================================

INSERT INTO public.usuarios (
    id,
    nome,
    email,
    perfil
)

SELECT
    id,
    'Administrador Teste',
    email,
    'administrador'

FROM auth.users

WHERE lower(email) = 'admin@clinicafacil.test'

ON CONFLICT (id) DO NOTHING;


-- Usuario recepcionista

INSERT INTO public.usuarios (
    id,
    nome,
    email,
    perfil
)

SELECT
    id,
    'Recepcionista Teste',
    email,
    'recepcionista'

FROM auth.users

WHERE lower(email) = 'recepcao@clinicafacil.test'

ON CONFLICT (id) DO NOTHING;


-- Usuario medico

INSERT INTO public.usuarios (
    id,
    nome,
    email,
    perfil
)

SELECT
    id,
    'Medico Teste',
    email,
    'medico'

FROM auth.users

WHERE lower(email) = 'medico@clinicafacil.test'

ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- 2. INSERCAO DE ESPECIALIDADES
-- =====================================================

INSERT INTO public.especialidades (nome)

VALUES
    ('Cardiologia'),
    ('Pediatria'),
    ('Dermatologia'),
    ('Ortopedia'),
    ('Clinica Geral')

ON CONFLICT (nome) DO NOTHING;

-- =====================================================
-- 3. INSERCAO DE PACIENTES
-- Todos os CPFs abaixo sao ficticios.
-- =====================================================

INSERT INTO public.pacientes (
    nome,
    cpf,
    data_nascimento,
    telefone,
    email
)

VALUES

(
    'Joao Silva Teste',
    '11111111111',
    '1990-05-15',
    '(88) 90000-0001',
    'joao.teste@example.invalid'
),

(
    'Maria Oliveira Teste',
    '22222222222',
    '1985-08-20',
    '(88) 90000-0002',
    'maria.teste@example.invalid'
),

(
    'Pedro Santos Teste',
    '33333333333',
    '2010-03-10',
    '(88) 90000-0003',
    'pedro.teste@example.invalid'
),

(
    'Ana Costa Teste',
    '44444444444',
    '1995-11-25',
    '(88) 90000-0004',
    'ana.teste@example.invalid'
),

(
    'Lucas Ferreira Teste',
    '55555555555',
    '1978-02-12',
    '(88) 90000-0005',
    'lucas.teste@example.invalid'
)

ON CONFLICT (cpf) DO NOTHING;

-- =====================================================
-- 4. INSERCAO DE MEDICOS
-- Os registros profissionais sao ficticios.
-- =====================================================

INSERT INTO public.medicos (
    nome,
    crm,
    uf,
    especialidade_id,
    usuario_id,
    telefone
)

SELECT
    dados.nome,
    dados.crm,
    dados.uf,
    e.id,
    dados.usuario_id,
    dados.telefone

FROM (
    VALUES

    (
        'Dra. Carla Mendes',
        'TESTE001',
        'CE',
        'Cardiologia',
        NULL::UUID,
        '(88) 90000-0101'
    ),

    (
        'Dr. Roberto Almeida',
        'TESTE002',
        'CE',
        'Pediatria',
        NULL::UUID,
        '(88) 90000-0102'
    ),

    (
        'Dra. Fernanda Lima',
        'TESTE003',
        'CE',
        'Dermatologia',
        NULL::UUID,
        '(88) 90000-0103'
    ),

    (
        'Dr. Marcos Oliveira',
        'TESTE004',
        'CE',
        'Ortopedia',
        NULL::UUID,
        '(88) 90000-0104'
    ),

    (
        'Dr. Paulo Henrique',
        'TESTE005',
        'CE',
        'Clinica Geral',
        (
            SELECT id
            FROM public.usuarios
            WHERE email = 'medico@clinicafacil.test'
        ),
        '(88) 90000-0105'
    )

) AS dados(
    nome,
    crm,
    uf,
    especialidade,
    usuario_id,
    telefone
)

INNER JOIN public.especialidades e
    ON e.nome = dados.especialidade

WHERE NOT EXISTS (
    SELECT 1
    FROM public.medicos m
    WHERE m.crm = dados.crm
    AND m.uf = dados.uf
);

-- =====================================================
-- 5. INSERCAO DE CONSULTAS
-- Os agendamentos sao totalmente ficticios.
-- =====================================================

INSERT INTO public.consultas (
    paciente_id,
    medico_id,
    usuario_id,
    data_hora,
    status,
    motivo
)

SELECT
    p.id,
    m.id,
    u.id,
    dados.data_hora,
    dados.status,
    dados.motivo

FROM (
    VALUES

    -- Consultas realizadas

    (
        '11111111111',
        'TESTE001',
        '2026-11-10 09:00:00-03'::TIMESTAMPTZ,
        'Realizada',
        'Avaliacao cardiologica'
    ),

    (
        '22222222222',
        'TESTE003',
        '2026-11-12 10:00:00-03'::TIMESTAMPTZ,
        'Realizada',
        'Avaliacao dermatologica'
    ),

    (
        '33333333333',
        'TESTE002',
        '2026-11-15 14:00:00-03'::TIMESTAMPTZ,
        'Realizada',
        'Consulta pediatrica'
    ),

    (
        '44444444444',
        'TESTE004',
        '2026-11-18 08:00:00-03'::TIMESTAMPTZ,
        'Realizada',
        'Avaliacao ortopedica'
    ),

    -- Consultas agendadas

    (
        '55555555555',
        'TESTE005',
        '2026-12-08 09:00:00-03'::TIMESTAMPTZ,
        'Agendada',
        'Consulta de rotina'
    ),

    (
        '11111111111',
        'TESTE001',
        '2026-12-09 10:00:00-03'::TIMESTAMPTZ,
        'Agendada',
        'Retorno cardiologico'
    ),

    -- Consulta cancelada

    (
        '22222222222',
        'TESTE003',
        '2026-11-20 15:00:00-03'::TIMESTAMPTZ,
        'Cancelada',
        'Consulta cancelada pelo paciente'
    )

) AS dados(
    cpf,
    crm,
    data_hora,
    status,
    motivo
)

-- Localiza o paciente pelo CPF
INNER JOIN public.pacientes p
    ON p.cpf = dados.cpf

-- Localiza o medico pelo CRM
INNER JOIN public.medicos m
    ON m.crm = dados.crm
    AND m.uf = 'CE'

-- Identifica o usuario responsavel pelo agendamento
CROSS JOIN public.usuarios u

WHERE u.email = 'recepcao@clinicafacil.test'

-- Evita inserir novamente o mesmo agendamento
AND NOT EXISTS (
    SELECT 1
    FROM public.consultas c
    WHERE c.medico_id = m.id
    AND c.data_hora = dados.data_hora
);

-- =====================================================
-- 6. INSERCAO DE ATENDIMENTOS
-- Apenas consultas realizadas recebem atendimento.
-- =====================================================

INSERT INTO public.atendimentos (
    consulta_id,
    registrado_por,
    data_atendimento,
    observacoes
)

SELECT
    c.id,
    u.id,
    dados.data_atendimento,
    dados.observacoes

FROM (
    VALUES

    (
        '11111111111',
        '2026-11-10 09:00:00-03'::TIMESTAMPTZ,
        DATE '2026-11-10',
        'Atendimento concluido. Dados ficticios.'
    ),

    (
        '22222222222',
        '2026-11-12 10:00:00-03'::TIMESTAMPTZ,
        DATE '2026-11-12',
        'Atendimento concluido. Dados ficticios.'
    ),

    (
        '33333333333',
        '2026-11-15 14:00:00-03'::TIMESTAMPTZ,
        DATE '2026-11-15',
        'Atendimento concluido. Dados ficticios.'
    ),

    (
        '44444444444',
        '2026-11-18 08:00:00-03'::TIMESTAMPTZ,
        DATE '2026-11-18',
        'Atendimento concluido. Dados ficticios.'
    )

) AS dados(
    cpf,
    data_hora,
    data_atendimento,
    observacoes
)

-- Localiza a consulta correspondente
INNER JOIN public.pacientes p
    ON p.cpf = dados.cpf

INNER JOIN public.consultas c
    ON c.paciente_id = p.id
    AND c.data_hora = dados.data_hora
    AND c.status = 'Realizada'

-- Identifica o administrador responsavel pelo registro
CROSS JOIN public.usuarios u

WHERE u.email = 'admin@clinicafacil.test'

-- Impede duplicacao do atendimento
AND NOT EXISTS (
    SELECT 1
    FROM public.atendimentos a
    WHERE a.consulta_id = c.id
);