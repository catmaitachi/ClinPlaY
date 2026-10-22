-- V11: contato confirmado e o código do telefone (decisão NOT-L1 do Lucas, 22/10/2026).
--
-- Notificação só sai por contato confirmado. O e-mail se confirma no cadastro (o GoTrue só
-- abre sessão depois do código enviado a ele); o telefone, no perfil, com um código de 6
-- dígitos pelo WhatsApp. O convite para quem ainda não tem conta é a exceção, e não passa
-- por aqui.

ALTER TABLE clinplay.usuarios
    ADD COLUMN email_confirmado_em timestamp(6) with time zone,
    ADD COLUMN telefone_confirmado_em timestamp(6) with time zone;

-- Quem já tem perfil: a data de confirmação do e-mail vem do GoTrue. Só LÊ o `auth.users`
-- (nenhum objeto nosso mora lá), e só se a coluna existir: o banco de teste tem um
-- `auth.users` reduzido, sem ela.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = 'auth' AND table_name = 'users' AND column_name = 'email_confirmed_at') THEN
        EXECUTE 'UPDATE clinplay.usuarios u SET email_confirmado_em = a.email_confirmed_at
                 FROM auth.users a WHERE a.id = u.id AND a.email_confirmed_at IS NOT NULL';
    END IF;
END $$;

-- O código que confirma o telefone: um por conta, o último pedido. Guarda o hash, nunca o
-- código; o telefone para o qual foi, para um código não confirmar um número trocado
-- depois; e os contadores que seguram tentativa e reenvio.
CREATE TABLE clinplay.codigos_de_telefone (
    usuario_id uuid NOT NULL PRIMARY KEY REFERENCES clinplay.usuarios(id) ON DELETE CASCADE,
    telefone character varying(20) NOT NULL,
    codigo_hash character varying(64) NOT NULL,
    expira_em timestamp(6) with time zone NOT NULL,
    tentativas integer NOT NULL DEFAULT 0,
    ultimo_envio_em timestamp(6) with time zone NOT NULL,
    -- Reenvios contados numa janela de 24 horas, que começa no primeiro envio dela.
    envios integer NOT NULL DEFAULT 1,
    janela_desde timestamp(6) with time zone NOT NULL
);
ALTER TABLE clinplay.codigos_de_telefone ENABLE ROW LEVEL SECURITY;
ALTER TABLE ONLY clinplay.codigos_de_telefone FORCE ROW LEVEL SECURITY;
REVOKE ALL ON clinplay.codigos_de_telefone FROM anon, authenticated;
