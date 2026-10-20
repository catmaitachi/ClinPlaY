-- Contas fictícias para os testes de integração, aplicadas pelo Flyway depois das
-- migrations (só nos testes: `BancoDeTesteIT` acrescenta esta pasta às locations).
-- Os ids são fixos e ordenados de propósito: as ITs pegam "os dois primeiros
-- fisioterapeutas" e "o primeiro paciente" por `order by id`.

insert into auth.users (id, email) values
    ('00000000-0000-4000-8000-000000000001', 'fisio.um@exemplo.invalido'),
    ('00000000-0000-4000-8000-000000000002', 'fisio.dois@exemplo.invalido'),
    ('00000000-0000-4000-8000-000000000003', 'paciente.um@exemplo.invalido'),
    -- Duas credenciais sem perfil: o primeiro acesso, antes do POST /api/perfil.
    ('00000000-0000-4000-8000-000000000008', 'sem.perfil.um@exemplo.invalido'),
    ('00000000-0000-4000-8000-000000000009', 'sem.perfil.dois@exemplo.invalido')
on conflict do nothing;

insert into clinplay.conselhos (id, nome, numero, uf) values
    ('00000000-0000-4000-8000-0000000000c1', 'CREFITO', '4', 'MG')
on conflict do nothing;

insert into clinplay.usuarios (role, id, email, nascimento, nome, status, telefone) values
    ('FISIOTERAPEUTA', '00000000-0000-4000-8000-000000000001', 'fisio.um@exemplo.invalido', '1980-05-10', 'Fisio Um', 1, '31999990001'),
    ('FISIOTERAPEUTA', '00000000-0000-4000-8000-000000000002', 'fisio.dois@exemplo.invalido', '1985-07-20', 'Fisio Dois', 1, '31999990002'),
    ('PACIENTE', '00000000-0000-4000-8000-000000000003', 'paciente.um@exemplo.invalido', '1990-01-15', 'Paciente Um', 1, '31999990003')
on conflict do nothing;

insert into clinplay.fisioterapeutas (id, especialidade, registro, conselho_id) values
    ('00000000-0000-4000-8000-000000000001', 'Ortopedia', '100001-F', '00000000-0000-4000-8000-0000000000c1'),
    ('00000000-0000-4000-8000-000000000002', 'Neurologia', '100002-F', '00000000-0000-4000-8000-0000000000c1')
on conflict do nothing;

insert into clinplay.pacientes (id) values ('00000000-0000-4000-8000-000000000003')
on conflict do nothing;
