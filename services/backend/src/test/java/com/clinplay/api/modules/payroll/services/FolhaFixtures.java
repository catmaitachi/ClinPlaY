package com.clinplay.api.modules.payroll.services;

import static com.clinplay.api.modules.clinics.services.Fixtures.fisio;
import static com.clinplay.api.modules.clinics.services.Fixtures.vinculo;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.UUID;

import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.clinics.models.Permissoes;
import com.clinplay.api.modules.payroll.dtos.LancamentoRequest;
import com.clinplay.api.modules.payroll.models.Contracheque;
import com.clinplay.api.modules.payroll.models.ContratoTrabalho;
import com.clinplay.api.modules.payroll.models.FolhaPagamento;
import com.clinplay.api.modules.payroll.models.LancamentoFolha;
import com.clinplay.api.modules.payroll.models.enums.CategoriaLancamento;
import com.clinplay.api.modules.payroll.models.enums.TipoLancamento;

/** Peças comuns aos testes da folha, por cima das {@code Fixtures} da área clínica. */
final class FolhaFixtures {

    private FolhaFixtures() {
    }

    static ContratoTrabalho contrato(Clinica clinica, String nome, String salario) {
        ContratoTrabalho c = new ContratoTrabalho(vinculo(clinica, fisio(nome), Permissoes.nenhuma()));
        c.setId(UUID.randomUUID());
        c.setCargo("Fisioterapeuta");
        c.setSalarioBase(new BigDecimal(salario));
        c.setAdmissao(LocalDate.of(2024, 3, 1));
        return c;
    }

    static FolhaPagamento folha(Clinica clinica, YearMonth competencia) {
        FolhaPagamento f = new FolhaPagamento(clinica, competencia);
        f.setId(UUID.randomUUID());
        return f;
    }

    static Contracheque contracheque(FolhaPagamento folha, ContratoTrabalho contrato) {
        Contracheque c = new Contracheque(folha, contrato);
        c.setId(UUID.randomUUID());
        return c;
    }

    static LancamentoFolha salvo(Contracheque contracheque, CategoriaLancamento categoria, TipoLancamento tipo,
            String valor, String quantidade) {
        LancamentoFolha l = new LancamentoFolha(contracheque);
        l.setId(UUID.randomUUID());
        l.setCategoria(categoria);
        l.setNatureza(categoria.getNatureza());
        l.setTipo(tipo);
        l.setValor(new BigDecimal(valor));
        l.setQuantidade(new BigDecimal(quantidade));
        return l;
    }

    static LancamentoRequest pedido(CategoriaLancamento categoria, String descricao, TipoLancamento tipo, String valor,
            String quantidade) {
        return new LancamentoRequest(categoria, descricao, tipo, new BigDecimal(valor), new BigDecimal(quantidade));
    }

    static ClinProfissional gerente(Clinica clinica) {
        Permissoes p = Permissoes.nenhuma();
        p.setAdminFolha(true);
        return vinculo(clinica, fisio("Gerente"), p);
    }

}
