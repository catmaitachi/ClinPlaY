-- V1: a baseline. É o schema `clinplay` como ele está no banco do time em 19/10/2026:
-- o que o `ddl-auto=update` criou com a main e a branch da área clínica (17 tabelas),
-- mais as FKs para `auth.users` que o `docs/claude/auth-e-supabase.md` mandava aplicar
-- à mão. Gerada por `pg_dump --schema-only` num Postgres descartável onde o backend
-- daquele commit (3faff95) subiu uma vez.
--
-- No banco do time ela NÃO roda: `baseline-on-migrate` marca a V1 como aplicada e as
-- migrations seguintes partem dali. Num banco novo (testes, ambiente local) ela cria tudo.
-- Por isso esta migration nunca muda: o que mudar no schema vira V2, V3...

CREATE SCHEMA IF NOT EXISTS clinplay;

CREATE TABLE clinplay.administradores (
    id uuid NOT NULL
);

ALTER TABLE ONLY clinplay.administradores FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.clin_pacientes (
    id uuid NOT NULL,
    clinica_id uuid NOT NULL,
    paciente_id uuid NOT NULL
);

ALTER TABLE ONLY clinplay.clin_pacientes FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.clin_profissionais (
    id uuid NOT NULL,
    perm_admin_agenda boolean NOT NULL,
    perm_admin_clinica boolean NOT NULL,
    perm_admin_exercicios boolean NOT NULL,
    perm_admin_folha boolean NOT NULL,
    perm_admin_pacientes boolean NOT NULL,
    perm_admin_profissionais boolean NOT NULL,
    perm_admin_tratamentos boolean NOT NULL,
    perm_dono boolean NOT NULL,
    clinica_id uuid NOT NULL,
    profissional_id uuid NOT NULL
);

ALTER TABLE ONLY clinplay.clin_profissionais FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.clinicas (
    id uuid NOT NULL,
    cidade character varying(80) NOT NULL,
    cnpj character varying(14) NOT NULL,
    especialidade character varying(80) NOT NULL,
    nome character varying(120) NOT NULL,
    tag character varying(40) NOT NULL,
    uf character varying(2) NOT NULL
);

ALTER TABLE ONLY clinplay.clinicas FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.conselhos (
    id uuid NOT NULL,
    nome character varying(255) NOT NULL,
    numero character varying(255) NOT NULL,
    uf character varying(255) NOT NULL
);

ALTER TABLE ONLY clinplay.conselhos FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.convites (
    id uuid NOT NULL,
    codigo character varying(16) NOT NULL,
    criado_em timestamp(6) with time zone NOT NULL,
    expira_em timestamp(6) with time zone,
    revogado_em timestamp(6) with time zone,
    tipo character varying(20) NOT NULL,
    usos integer NOT NULL,
    usos_maximos integer,
    clinica_id uuid NOT NULL,
    criado_por_id uuid,
    CONSTRAINT convites_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['PACIENTE'::character varying, 'PROFISSIONAL'::character varying])::text[])))
);

ALTER TABLE ONLY clinplay.convites FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.cupom_planos (
    cupom_id uuid NOT NULL,
    plano character varying(80) NOT NULL,
    ordem integer NOT NULL,
    CONSTRAINT cupom_planos_ordem_check CHECK ((ordem >= 0))
);

ALTER TABLE ONLY clinplay.cupom_planos FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.cupons (
    id uuid NOT NULL,
    ativo boolean NOT NULL,
    codigo character varying(40) NOT NULL,
    desconto numeric(12,2) NOT NULL,
    descricao character varying(200),
    fim date,
    inicio date,
    limite_por_clinica integer,
    limite_total integer,
    tipo character varying(20) NOT NULL,
    CONSTRAINT cupons_check CHECK (((desconto > (0)::numeric) AND (((tipo)::text <> 'PERCENTUAL'::text) OR (desconto <= (100)::numeric)) AND ((inicio IS NULL) OR (fim IS NULL) OR (inicio <= fim)) AND ((limite_total IS NULL) OR (limite_total > 0)) AND ((limite_por_clinica IS NULL) OR (limite_por_clinica > 0)) AND ((limite_total IS NULL) OR (limite_por_clinica IS NULL) OR (limite_por_clinica <= limite_total)))),
    CONSTRAINT cupons_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['PERCENTUAL'::character varying, 'VALOR_FIXO'::character varying])::text[])))
);

ALTER TABLE ONLY clinplay.cupons FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.eventos_historico (
    id uuid NOT NULL,
    descricao character varying(300) NOT NULL,
    entidade character varying(40) NOT NULL,
    quando timestamp(6) with time zone NOT NULL,
    tipo character varying(20) NOT NULL,
    clin_profissional_id uuid,
    clinica_id uuid NOT NULL,
    CONSTRAINT eventos_historico_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['CRIOU'::character varying, 'EDITOU'::character varying, 'EXCLUIU'::character varying, 'SOLICITOU'::character varying, 'APROVOU'::character varying, 'RECUSOU'::character varying, 'VINCULOU'::character varying, 'DESVINCULOU'::character varying, 'FINALIZOU'::character varying])::text[])))
);

ALTER TABLE ONLY clinplay.eventos_historico FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.exercicios (
    id uuid NOT NULL,
    padrao_repeticoes integer NOT NULL,
    padrao_tempo_acao double precision NOT NULL,
    padrao_tempo_descanso double precision NOT NULL,
    padrao_tempo_intervalo double precision NOT NULL,
    padrao_tempo_sub double precision NOT NULL,
    padrao_vezes integer NOT NULL,
    descricao character varying(2000),
    jogo character varying(20),
    nome character varying(120) NOT NULL,
    situacao character varying(20) NOT NULL,
    url_video character varying(500),
    clinica_id uuid,
    origem_id uuid,
    CONSTRAINT exercicios_jogo_check CHECK (((jogo)::text = ANY ((ARRAY['ALVO_CIRCULAR'::character varying, 'PENDULO'::character varying, 'ESCALADA'::character varying, 'EQUILIBRIO'::character varying, 'RITMO'::character varying, 'PONTARIA'::character varying])::text[]))),
    CONSTRAINT exercicios_situacao_check CHECK (((situacao)::text = ANY ((ARRAY['PUBLICADO'::character varying, 'PROPOSTO'::character varying, 'ARQUIVADO'::character varying])::text[])))
);

ALTER TABLE ONLY clinplay.exercicios FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.fisioterapeutas (
    cpf character varying(255),
    especialidade character varying(255) NOT NULL,
    registro character varying(30) NOT NULL,
    id uuid NOT NULL,
    conselho_id uuid NOT NULL
);

ALTER TABLE ONLY clinplay.fisioterapeutas FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.lembretes (
    tratamento_id uuid NOT NULL,
    exercicios boolean NOT NULL,
    sequencia boolean NOT NULL
);

ALTER TABLE ONLY clinplay.lembretes FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.pacientes (
    id uuid NOT NULL
);

ALTER TABLE ONLY clinplay.pacientes FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.prescricoes (
    id uuid NOT NULL,
    custom_repeticoes integer NOT NULL,
    custom_tempo_acao double precision NOT NULL,
    custom_tempo_descanso double precision NOT NULL,
    custom_tempo_intervalo double precision NOT NULL,
    custom_tempo_sub double precision NOT NULL,
    custom_vezes integer NOT NULL,
    observacao character varying(300),
    exercicio_id uuid NOT NULL,
    tratamento_id uuid NOT NULL
);

ALTER TABLE ONLY clinplay.prescricoes FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.solicitacoes (
    tipo character varying(20) NOT NULL,
    id uuid NOT NULL,
    mensagem character varying(500),
    resposta character varying(500),
    situacao character varying(20) NOT NULL,
    solicitado_em timestamp(6) with time zone NOT NULL,
    clinica_id uuid NOT NULL,
    paciente_id uuid,
    profissional_id uuid,
    exercicio_id uuid,
    CONSTRAINT solicitacoes_situacao_check CHECK (((situacao)::text = ANY ((ARRAY['PENDENTE'::character varying, 'APROVADA'::character varying, 'RECUSADA'::character varying, 'ARQUIVADA'::character varying])::text[]))),
    CONSTRAINT solicitacoes_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['PACIENTE'::character varying, 'PROFISSIONAL'::character varying, 'EXERCICIO'::character varying])::text[])))
);

ALTER TABLE ONLY clinplay.solicitacoes FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.tratamentos (
    id uuid NOT NULL,
    data_retorno date,
    descricao character varying(2000),
    google_event_id character varying(255),
    inicio date NOT NULL,
    progressao double precision NOT NULL,
    sequencia integer NOT NULL,
    ultima_acao date,
    valor numeric(12,2),
    clin_paciente_id uuid NOT NULL,
    clin_profissional_id uuid NOT NULL
);

ALTER TABLE ONLY clinplay.tratamentos FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.usuarios (
    role character varying(31) NOT NULL,
    id uuid NOT NULL,
    avatar text,
    deletado_em date,
    desabilitado_em date,
    email character varying(255) NOT NULL,
    nascimento date NOT NULL,
    nome character varying(80) NOT NULL,
    pref_alto_contraste boolean DEFAULT false NOT NULL,
    pref_reduzir_movimento boolean DEFAULT false NOT NULL,
    pref_reduzir_transparencia boolean DEFAULT false NOT NULL,
    pref_tamanho_fonte character varying(16) DEFAULT 'PADRAO'::character varying NOT NULL,
    pref_tema character varying(16) DEFAULT 'SISTEMA'::character varying NOT NULL,
    status smallint NOT NULL,
    telefone character varying(255) NOT NULL,
    CONSTRAINT usuarios_pref_tamanho_fonte_check CHECK (((pref_tamanho_fonte)::text = ANY ((ARRAY['PADRAO'::character varying, 'GRANDE'::character varying, 'MAIOR'::character varying])::text[]))),
    CONSTRAINT usuarios_pref_tema_check CHECK (((pref_tema)::text = ANY ((ARRAY['SISTEMA'::character varying, 'CLARO'::character varying, 'ESCURO'::character varying])::text[]))),
    CONSTRAINT usuarios_role_check CHECK (((role)::text = ANY ((ARRAY['Usuario'::character varying, 'ADMINISTRADOR'::character varying, 'FISIOTERAPEUTA'::character varying, 'PACIENTE'::character varying])::text[]))),
    CONSTRAINT usuarios_status_check CHECK ((status = ANY (ARRAY[0, 1, 2])))
);

ALTER TABLE ONLY clinplay.usuarios FORCE ROW LEVEL SECURITY;

ALTER TABLE ONLY clinplay.administradores
    ADD CONSTRAINT administradores_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.clin_pacientes
    ADD CONSTRAINT clin_pacientes_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.clin_profissionais
    ADD CONSTRAINT clin_profissionais_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.clinicas
    ADD CONSTRAINT clinicas_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.conselhos
    ADD CONSTRAINT conselhos_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.convites
    ADD CONSTRAINT convites_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.cupom_planos
    ADD CONSTRAINT cupom_planos_pkey PRIMARY KEY (cupom_id, ordem);

ALTER TABLE ONLY clinplay.cupons
    ADD CONSTRAINT cupons_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.eventos_historico
    ADD CONSTRAINT eventos_historico_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.exercicios
    ADD CONSTRAINT exercicios_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.fisioterapeutas
    ADD CONSTRAINT fisioterapeutas_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.lembretes
    ADD CONSTRAINT lembretes_pkey PRIMARY KEY (tratamento_id);

ALTER TABLE ONLY clinplay.pacientes
    ADD CONSTRAINT pacientes_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.prescricoes
    ADD CONSTRAINT prescricoes_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.solicitacoes
    ADD CONSTRAINT solicitacoes_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.tratamentos
    ADD CONSTRAINT tratamentos_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.clin_pacientes
    ADD CONSTRAINT uk33lyhnpbghdr9e6q5uc6gorif UNIQUE (clinica_id, paciente_id);

ALTER TABLE ONLY clinplay.clinicas
    ADD CONSTRAINT uk4grrphddw3v9abj71t6or7190 UNIQUE (cnpj);

ALTER TABLE ONLY clinplay.conselhos
    ADD CONSTRAINT uk_conselhos_nome_numero UNIQUE (nome, numero);

ALTER TABLE ONLY clinplay.fisioterapeutas
    ADD CONSTRAINT ukbhddhrjs675xh6fulf4l5u0c4 UNIQUE (registro);

ALTER TABLE ONLY clinplay.convites
    ADD CONSTRAINT ukbv28m9xed2qrgsscbv203iooc UNIQUE (codigo);

ALTER TABLE ONLY clinplay.clinicas
    ADD CONSTRAINT ukd339bwg4pmyppd2finuq68q27 UNIQUE (tag);

ALTER TABLE ONLY clinplay.cupons
    ADD CONSTRAINT ukfwxbn8wj3xijqpw9x0hevuba6 UNIQUE (codigo);

ALTER TABLE ONLY clinplay.usuarios
    ADD CONSTRAINT ukkfsp0s1tflm1cwlj8idhqsad0 UNIQUE (email);

ALTER TABLE ONLY clinplay.clin_profissionais
    ADD CONSTRAINT ukpq6k2v04jt0or1t19ggv4xjrj UNIQUE (clinica_id, profissional_id);

ALTER TABLE ONLY clinplay.fisioterapeutas
    ADD CONSTRAINT ukqfa6lmmjgq33vdx07b6kiq63r UNIQUE (cpf);

ALTER TABLE ONLY clinplay.prescricoes
    ADD CONSTRAINT ukqgbjivhai2rujqiqnigclbr9e UNIQUE (tratamento_id, exercicio_id);

ALTER TABLE ONLY clinplay.usuarios
    ADD CONSTRAINT usuarios_pkey PRIMARY KEY (id);

CREATE INDEX ix_eventos_clinica_quando ON clinplay.eventos_historico USING btree (clinica_id, quando);

ALTER TABLE ONLY clinplay.clin_pacientes
    ADD CONSTRAINT fk2w5h36p6w0b07w6y9qg0077xw FOREIGN KEY (paciente_id) REFERENCES clinplay.pacientes(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.solicitacoes
    ADD CONSTRAINT fk3lsq07a45h12ptn7fptqiu8le FOREIGN KEY (exercicio_id) REFERENCES clinplay.exercicios(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.clin_profissionais
    ADD CONSTRAINT fk41to21li1g0t1ad56nhb91al6 FOREIGN KEY (clinica_id) REFERENCES clinplay.clinicas(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.lembretes
    ADD CONSTRAINT fk4jjbhmub7hc7kylhi5t3bh1j5 FOREIGN KEY (tratamento_id) REFERENCES clinplay.tratamentos(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.clin_profissionais
    ADD CONSTRAINT fk5u4qtgtrpb9sqe77ggs41cr2u FOREIGN KEY (profissional_id) REFERENCES clinplay.fisioterapeutas(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.solicitacoes
    ADD CONSTRAINT fk695dr6hvchm2rcr3ye0j7okow FOREIGN KEY (profissional_id) REFERENCES clinplay.fisioterapeutas(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.solicitacoes
    ADD CONSTRAINT fk6gwoffpdgu33ueh33lb6w1xqo FOREIGN KEY (clinica_id) REFERENCES clinplay.clinicas(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.pacientes
    ADD CONSTRAINT fk81otfusi9jbhxxlftr9sy1dav FOREIGN KEY (id) REFERENCES clinplay.usuarios(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.usuarios
    ADD CONSTRAINT fk_usuarios_auth_users FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.cupom_planos
    ADD CONSTRAINT fkaoy9glmfkkycy4seaxl33qjvu FOREIGN KEY (cupom_id) REFERENCES clinplay.cupons(id);

ALTER TABLE ONLY clinplay.solicitacoes
    ADD CONSTRAINT fkc2acwh31wf4lrihonux7rirle FOREIGN KEY (paciente_id) REFERENCES clinplay.pacientes(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.tratamentos
    ADD CONSTRAINT fkc4p2tnnkbfuluqwnwxcp3b7ye FOREIGN KEY (clin_profissional_id) REFERENCES clinplay.clin_profissionais(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.fisioterapeutas
    ADD CONSTRAINT fkcgciqmk0gqgfc1tnba6t077y7 FOREIGN KEY (conselho_id) REFERENCES clinplay.conselhos(id);

ALTER TABLE ONLY clinplay.exercicios
    ADD CONSTRAINT fkco8ynkwmkwcd9umpp0r27w12e FOREIGN KEY (clinica_id) REFERENCES clinplay.clinicas(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.tratamentos
    ADD CONSTRAINT fke2a5vkajhllginyv5j3tpoter FOREIGN KEY (clin_paciente_id) REFERENCES clinplay.clin_pacientes(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.convites
    ADD CONSTRAINT fkg65kes128c3p8ettmbxmijv2y FOREIGN KEY (criado_por_id) REFERENCES clinplay.usuarios(id) ON DELETE SET NULL;

ALTER TABLE ONLY clinplay.administradores
    ADD CONSTRAINT fkk8pfcp9y41epaar30iqjcgy6u FOREIGN KEY (id) REFERENCES clinplay.usuarios(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.clin_pacientes
    ADD CONSTRAINT fklmms17gsjndqpr59ujy6m9kie FOREIGN KEY (clinica_id) REFERENCES clinplay.clinicas(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.convites
    ADD CONSTRAINT fkmxg7yyli1d6tjqktvgd6yy0yo FOREIGN KEY (clinica_id) REFERENCES clinplay.clinicas(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.prescricoes
    ADD CONSTRAINT fknn8jlfn73j3hoejkxbe7axrj1 FOREIGN KEY (tratamento_id) REFERENCES clinplay.tratamentos(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.prescricoes
    ADD CONSTRAINT fko13s3lffclvler76iy71fmu6m FOREIGN KEY (exercicio_id) REFERENCES clinplay.exercicios(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.eventos_historico
    ADD CONSTRAINT fkognke2mjjvvr34lsfv7ua4gff FOREIGN KEY (clin_profissional_id) REFERENCES clinplay.clin_profissionais(id) ON DELETE SET NULL;

ALTER TABLE ONLY clinplay.eventos_historico
    ADD CONSTRAINT fkojisr0mn0xy2ujn4p4l8vbkkn FOREIGN KEY (clinica_id) REFERENCES clinplay.clinicas(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.fisioterapeutas
    ADD CONSTRAINT fksht5obxvu6pppboam6jgjr4ep FOREIGN KEY (id) REFERENCES clinplay.usuarios(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.exercicios
    ADD CONSTRAINT fktmh7ju3uy8lhbf367btlkl9ba FOREIGN KEY (origem_id) REFERENCES clinplay.exercicios(id) ON DELETE SET NULL;

ALTER TABLE clinplay.administradores ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.clin_pacientes ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.clin_profissionais ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.clinicas ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.conselhos ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.convites ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.cupom_planos ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.cupons ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.eventos_historico ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.exercicios ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.fisioterapeutas ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.lembretes ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.pacientes ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.prescricoes ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.solicitacoes ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.tratamentos ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.usuarios ENABLE ROW LEVEL SECURITY;

-- A chave publicável do Supabase vai para o navegador; o que a torna inofensiva é o
-- banco recusar o que ela pede. RLS ligada e forçada acima, e nenhum privilégio aqui.
REVOKE ALL ON ALL TABLES IN SCHEMA clinplay FROM anon, authenticated;
