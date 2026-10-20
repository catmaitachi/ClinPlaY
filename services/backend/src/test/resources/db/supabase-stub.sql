-- O mínimo do Supabase que o backend toca, para os testes rodarem num Postgres
-- descartável: os papéis da Data API e as duas tabelas do GoTrue que o código lê.
-- As colunas são só as usadas; o resto do GoTrue não interessa aqui.

create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema auth;

create table auth.users (
    id         uuid primary key,
    email      text,
    created_at timestamptz not null default now()
);

create table auth.sessions (
    id           uuid primary key,
    user_id      uuid not null references auth.users (id) on delete cascade,
    created_at   timestamptz,
    updated_at   timestamptz,
    -- Sem fuso, como no GoTrue: é o motivo de o SessaoRepository ler as datas por epoch.
    refreshed_at timestamp,
    user_agent   text,
    ip           inet
);
