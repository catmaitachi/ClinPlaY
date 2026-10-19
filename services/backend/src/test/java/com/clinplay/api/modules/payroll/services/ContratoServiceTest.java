package com.clinplay.api.modules.payroll.services;

import static com.clinplay.api.modules.clinics.services.Fixtures.clinica;
import static com.clinplay.api.modules.clinics.services.Fixtures.fisio;
import static com.clinplay.api.modules.clinics.services.Fixtures.vinculo;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.contracheque;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.contrato;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.folha;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.gerente;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.salvo;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.clinics.models.EventoHistorico.TipoEvento;
import com.clinplay.api.modules.clinics.models.Permissoes;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinics.services.AcessoClinica;
import com.clinplay.api.modules.payroll.dtos.ContratoRequest;
import com.clinplay.api.modules.payroll.dtos.FuncionarioResponse;
import com.clinplay.api.modules.payroll.models.Contracheque;
import com.clinplay.api.modules.payroll.models.ContratoTrabalho;
import com.clinplay.api.modules.payroll.models.enums.CategoriaLancamento;
import com.clinplay.api.modules.payroll.models.enums.TipoLancamento;
import com.clinplay.api.modules.payroll.repositories.ContrachequeRepository;
import com.clinplay.api.modules.payroll.repositories.ContratoTrabalhoRepository;
import com.clinplay.api.modules.payroll.repositories.LancamentoFolhaRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

/** O contrato é o chão da folha: quem tem, quanto ganha, e o que muda quando o salário muda. */
@ExtendWith(MockitoExtension.class)
class ContratoServiceTest {

    @Mock private AcessoClinica acesso;
    @Mock private ClinProfissionalRepository profissionais;
    @Mock private ContratoTrabalhoRepository contratos;
    @Mock private ContrachequeRepository contracheques;
    @Mock private LancamentoFolhaRepository lancamentos;
    @Mock private HistoricoDaFolha historico;
    @InjectMocks private ContratoService servico;

    private final Clinica clinica = clinica();
    private final UUID usuario = UUID.randomUUID();
    private final ClinProfissional gerente = gerente(clinica);

    @BeforeEach
    void gerenteDaFolha() {
        when(acesso.exigir(clinica.getId(), usuario, Permissao.FOLHA)).thenReturn(gerente);
    }

    private static String codigo(Throwable erro) {
        return ((ApiException) erro).getCodigo();
    }

    private static ContratoRequest pedido(String salario) {
        return new ContratoRequest(" Fisioterapeuta ", new BigDecimal(salario), LocalDate.of(2024, 3, 1));
    }

    private ClinProfissional naEquipe(String nome) {
        ClinProfissional v = vinculo(clinica, fisio(nome), Permissoes.nenhuma());
        when(profissionais.findById(v.getId())).thenReturn(Optional.of(v));
        return v;
    }

    @Test
    @DisplayName("a lista é a equipe inteira, com o contrato de quem tem um")
    void lista() {
        ContratoTrabalho daAna = contrato(clinica, "Ana", "3000.00");
        ClinProfissional bia = vinculo(clinica, fisio("Bia"), Permissoes.nenhuma());
        when(profissionais.daClinica(clinica.getId())).thenReturn(List.of(daAna.getClinProfissional(), bia));
        when(contratos.daClinica(clinica.getId())).thenReturn(List.of(daAna));

        List<FuncionarioResponse> lista = servico.listar(clinica.getId(), usuario);

        assertThat(lista).extracting(FuncionarioResponse::nome).containsExactly("Ana", "Bia");
        assertThat(lista.get(0).contrato().salarioBase()).isEqualByComparingTo("3000.00");
        assertThat(lista.get(1).contrato()).isNull();
    }

    @Test
    @DisplayName("o primeiro contrato é criado, com o cargo aparado, e entra no histórico")
    void cria() {
        ClinProfissional ana = naEquipe("Ana");
        when(contratos.findByClinProfissionalId(ana.getId())).thenReturn(Optional.empty());

        FuncionarioResponse resposta = servico.salvar(clinica.getId(), usuario, ana.getId(), pedido("3200.00"));

        assertThat(resposta.contrato().cargo()).isEqualTo("Fisioterapeuta");
        verify(contratos).save(any(ContratoTrabalho.class));
        verify(historico).contrato(gerente, TipoEvento.CRIOU, "Ana");
    }

    @Test
    @DisplayName("vínculo de outra clínica responde como pessoa fora da equipe")
    void vinculoDeOutraClinica() {
        ClinProfissional deFora = vinculo(clinica(), fisio("Zé"), Permissoes.nenhuma());
        when(profissionais.findById(deFora.getId())).thenReturn(Optional.of(deFora));

        assertThatThrownBy(() -> servico.salvar(clinica.getId(), usuario, deFora.getId(), pedido("3000")))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("MEMBRO_NAO_ENCONTRADO"));
        verify(contratos, never()).save(any());
    }

    @Test
    @DisplayName("admissão fora de 1950 até o ano que vem é recusada")
    void admissaoInvalida() {
        ClinProfissional ana = naEquipe("Ana");

        assertThatThrownBy(() -> servico.salvar(clinica.getId(), usuario, ana.getId(),
                new ContratoRequest("Fisioterapeuta", BigDecimal.TEN, LocalDate.of(1900, 1, 1))))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("ADMISSAO_INVALIDA"));
    }

    @Test
    @DisplayName("mudar o salário refaz os contracheques das folhas abertas desse contrato")
    void reajusteRefazAbertos() {
        ContratoTrabalho contrato = contrato(clinica, "Ana", "3000.00");
        Contracheque aberto = contracheque(folha(clinica, YearMonth.of(2026, 10)), contrato);
        when(profissionais.findById(contrato.getClinProfissional().getId())).thenReturn(Optional.of(contrato.getClinProfissional()));
        when(contratos.findByClinProfissionalId(contrato.getClinProfissional().getId())).thenReturn(Optional.of(contrato));
        when(contracheques.abertosDoContratoParaEscrita(contrato.getId())).thenReturn(List.of(aberto));
        when(lancamentos.findByContrachequeId(aberto.getId())).thenReturn(List.of(
                salvo(aberto, CategoriaLancamento.ADIANTAMENTO_SALARIAL, TipoLancamento.FIXO, "500", "1")));

        servico.salvar(clinica.getId(), usuario, contrato.getClinProfissional().getId(), pedido("4000.00"));

        assertThat(aberto.getTotalProventos()).isEqualByComparingTo("4000.00");
        /* 4.000 − 500 − 368,60 de INSS (4.000 × 12% − 111,40); o IRRF a redução zera. */
        assertThat(aberto.getValorLiquido()).isEqualByComparingTo("3131.40");
        verify(historico).contrato(gerente, TipoEvento.EDITOU, "Ana");
    }

    @Test
    @DisplayName("salário menor que os descontos já lançados é recusado")
    void reajusteQueNaoCobre() {
        ContratoTrabalho contrato = contrato(clinica, "Ana", "3000.00");
        Contracheque aberto = contracheque(folha(clinica, YearMonth.of(2026, 10)), contrato);
        when(profissionais.findById(contrato.getClinProfissional().getId())).thenReturn(Optional.of(contrato.getClinProfissional()));
        when(contratos.findByClinProfissionalId(contrato.getClinProfissional().getId())).thenReturn(Optional.of(contrato));
        when(contracheques.abertosDoContratoParaEscrita(contrato.getId())).thenReturn(List.of(aberto));
        when(lancamentos.findByContrachequeId(aberto.getId())).thenReturn(List.of(
                salvo(aberto, CategoriaLancamento.ADIANTAMENTO_SALARIAL, TipoLancamento.FIXO, "2500", "1")));

        assertThatThrownBy(() -> servico.salvar(clinica.getId(), usuario, contrato.getClinProfissional().getId(),
                pedido("2000.00")))
                .satisfies(e -> {
                    assertThat(codigo(e)).isEqualTo("LIQUIDO_NEGATIVO");
                    assertThat(e.getMessage()).contains("outubro de 2026");
                });
    }

    @Test
    @DisplayName("contrato que já entrou numa folha não é excluído")
    void excluirEmUso() {
        ContratoTrabalho contrato = contrato(clinica, "Ana", "3000.00");
        when(profissionais.findById(contrato.getClinProfissional().getId())).thenReturn(Optional.of(contrato.getClinProfissional()));
        when(contratos.findByClinProfissionalId(contrato.getClinProfissional().getId())).thenReturn(Optional.of(contrato));
        when(contracheques.existsByContratoId(contrato.getId())).thenReturn(true);

        assertThatThrownBy(() -> servico.excluir(clinica.getId(), usuario, contrato.getClinProfissional().getId()))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("CONTRATO_EM_USO"));
        verify(contratos, never()).delete(any());
    }

    @Test
    @DisplayName("contrato sem contracheque sai, e entra no histórico")
    void exclui() {
        ContratoTrabalho contrato = contrato(clinica, "Ana", "3000.00");
        when(profissionais.findById(contrato.getClinProfissional().getId())).thenReturn(Optional.of(contrato.getClinProfissional()));
        when(contratos.findByClinProfissionalId(contrato.getClinProfissional().getId())).thenReturn(Optional.of(contrato));

        servico.excluir(clinica.getId(), usuario, contrato.getClinProfissional().getId());

        verify(contratos).delete(contrato);
        verify(historico).contrato(gerente, TipoEvento.EXCLUIU, "Ana");
    }

    @Test
    @DisplayName("contrato encerrado por rescisão não muda mais: o salário é a base da conta já feita")
    void encerrado() {
        ContratoTrabalho contrato = contrato(clinica, "Ana", "3000.00");
        contrato.setDemissao(LocalDate.of(2026, 10, 18));
        when(profissionais.findById(contrato.getClinProfissional().getId())).thenReturn(Optional.of(contrato.getClinProfissional()));
        when(contratos.findByClinProfissionalId(contrato.getClinProfissional().getId())).thenReturn(Optional.of(contrato));

        assertThatThrownBy(() -> servico.salvar(clinica.getId(), usuario, contrato.getClinProfissional().getId(), pedido("4000")))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("CONTRATO_ENCERRADO"));
        assertThat(contrato.getSalarioBase()).isEqualByComparingTo("3000.00");
    }

    @Test
    @DisplayName("contrato encerrado não é excluído, mesmo sem contracheque: a rescisão é registro")
    void excluirEncerrado() {
        ContratoTrabalho contrato = contrato(clinica, "Ana", "3000.00");
        contrato.setDemissao(LocalDate.of(2026, 10, 18));
        when(profissionais.findById(contrato.getClinProfissional().getId())).thenReturn(Optional.of(contrato.getClinProfissional()));
        when(contratos.findByClinProfissionalId(contrato.getClinProfissional().getId())).thenReturn(Optional.of(contrato));

        assertThatThrownBy(() -> servico.excluir(clinica.getId(), usuario, contrato.getClinProfissional().getId()))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("CONTRATO_ENCERRADO"));
        verify(contratos, never()).delete(any());
    }

}
