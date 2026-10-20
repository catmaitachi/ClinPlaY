package com.clinplay.api.modules.clinicas.services;

import java.time.LocalDate;
import java.util.UUID;

import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.Permissoes;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.enums.StatusConta;

/** Peças comuns aos testes da área clínica. */
public final class Fixtures {

    private Fixtures() {
    }

    public static Clinica clinica() {
        Clinica c = new Clinica();
        c.setId(UUID.randomUUID());
        c.setNome("Clínica Teste");
        c.setTag("clinica-teste");
        return c;
    }

    public static Fisioterapeuta fisio(String nome) {
        return Fisioterapeuta.builder().id(UUID.randomUUID()).nome(nome).email(nome.toLowerCase() + "@exemplo.invalid")
                .telefone("31999990000").nascimento(LocalDate.of(1990, 1, 1)).status(StatusConta.ATIVO)
                .registro("R-" + nome).especialidade("Ortopedia").build();
    }

    public static Paciente paciente(String nome) {
        return Paciente.builder().id(UUID.randomUUID()).nome(nome).email(nome.toLowerCase() + "@exemplo.invalid")
                .telefone("31999990000").nascimento(LocalDate.of(1990, 1, 1)).status(StatusConta.ATIVO).build();
    }

    public static ClinProfissional vinculo(Clinica clinica, Fisioterapeuta f, Permissoes permissoes) {
        ClinProfissional cp = new ClinProfissional(clinica, f, permissoes);
        cp.setId(UUID.randomUUID());
        return cp;
    }

    public static Permissoes so(Permissoes.Permissao permissao) {
        Permissoes p = Permissoes.nenhuma();
        switch (permissao) {
            case EXERCICIOS -> p.setAdminExercicios(true);
            case PACIENTES -> p.setAdminPacientes(true);
            case PROFISSIONAIS -> p.setAdminProfissionais(true);
            case CLINICA -> p.setAdminClinica(true);
            case ACOMPANHAMENTOS -> p.setAdminAcompanhamentos(true);
            case AGENDA -> p.setAdminAgenda(true);
            case FOLHA -> p.setAdminFolha(true);
        }
        return p;
    }

}
