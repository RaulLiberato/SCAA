-- =========================
-- TABELA USUARIOS
-- =========================

create table usuarios (
    id uuid primary key references auth.users(id) on delete cascade,

    nome text not null,

    email text unique,

    tipo text not null
    check (
        tipo in (
            'estudante',
            'coordenador'
        )
    ),

    created_at timestamp with time zone
    default now()
);

-- =========================
-- TABELA TIPOS_ATIVIDADE
-- =========================

create table tipos_atividade (
    id uuid primary key
    default gen_random_uuid(),

    nome text not null unique,

    created_at timestamp with time zone
    default now()
);

-- =========================
-- TABELA ATIVIDADES
-- =========================

create table atividades (
    id uuid primary key
    default gen_random_uuid(),

    usuario_id uuid not null
    references usuarios(id)
    on delete cascade,

    tipo_id uuid not null
    references tipos_atividade(id),

    titulo text not null,

    descricao text,

    data_atividade date not null,

    carga_horaria integer not null
    check (carga_horaria > 0),

    status text not null
    default 'PENDENTE'
    check (
        status in (
            'PENDENTE',
            'APROVADA',
            'RECUSADA'
        )
    ),

    created_at timestamp with time zone
    default now()
);

-- =========================
-- INDEXES
-- =========================

create index idx_atividades_usuario
on atividades(usuario_id);

create index idx_atividades_tipo
on atividades(tipo_id);

create index idx_atividades_status
on atividades(status);

create index idx_atividades_data
on atividades(data_atividade);

-- =========================
-- INSERTS TIPOS DE ATIVIDADE
-- =========================

insert into tipos_atividade (nome)
values
('Palestra'),
('Workshop'),
('Minicurso'),
('Projeto de Pesquisa'),
('Projeto de Extensão'),
('Atividade Complementar'),
('Monitoria'),
('Evento Acadêmico');