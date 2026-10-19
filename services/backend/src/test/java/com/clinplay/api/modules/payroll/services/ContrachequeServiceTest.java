package com.clinplay.api.modules.payroll.services;

import static com.clinplay.api.modules.clinics.services.Fixtures.clinica;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.contracheque;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.contrato;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.folha;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.gerente;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.time.YearMonth;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.clinplay.api.modules.clinics.errors.ClinicaErros;
import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.services.AcessoClinica;
import com.clinplay.api.modules.payroll.models.Contracheque;
import com.clinplay.api.modules.payroll.repositories.ContrachequeRepository;
import com.clinplay.api.modules.payroll.repositories.LancamentoFolhaRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

/** As portas do contracheque em PDF (RF29): quem pode baixar, e de qual clínica. */
@ExtendWith(MockitoExtension.class)
class ContrachequeServiceTest {

    @Mock private AcessoClinica acesso;
    @Mock private ContrachequeRepository contracheques;
    @Mock private LancamentoFolhaRepository lancamentos;
    @InjectMocks private ContrachequeService servico;

    private final Clinica clinica = clinica();
    private final UUID usuario = UUID.randomUUID();
    private final Contracheque daAna = contracheque(folha(clinica, YearMonth.of(2026, 10)), contrato(clinica, "Ana Souza", "3000.00"));

    private static String codigo(Throwable erro) {
        return ((ApiException) erro).getCodigo();
    }

    @Test
    @DisplayName("quem administra a folha baixa o PDF, com o nome do arquivo pela competência e pela pessoa")
    void baixa() {
        when(acesso.exigir(clinica.getId(), usuario, Permissao.FOLHA)).thenReturn(gerente(clinica));
        when(contracheques.paraDocumento(daAna.getId(), clinica.getId())).thenReturn(Optional.of(daAna));
        when(lancamentos.findByContrachequeId(daAna.getId())).thenReturn(List.of());

        ContrachequeService.Documento documento = servico.pdf(clinica.getId(), usuario, daAna.getId());

        assertThat(documento.nomeDoArquivo()).isEqualTo("contracheque-2026-10-ana-souza.pdf");
        assertThat(new String(documento.conteudo(), 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
    }

    @Test
    @DisplayName("sem a permissão de folha, nada é lido")
    void semPermissao() {
        when(acesso.exigir(clinica.getId(), usuario, Permissao.FOLHA)).thenThrow(ClinicaErros.semPermissao());

        assertThatThrownBy(() -> servico.pdf(clinica.getId(), usuario, daAna.getId()))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("SEM_PERMISSAO"));
        verifyNoInteractions(contracheques, lancamentos);
    }

    @Test
    @DisplayName("contracheque de outra clínica responde como inexistente")
    void deOutraClinica() {
        when(acesso.exigir(clinica.getId(), usuario, Permissao.FOLHA)).thenReturn(gerente(clinica));
        when(contracheques.paraDocumento(daAna.getId(), clinica.getId())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> servico.pdf(clinica.getId(), usuario, daAna.getId()))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("CONTRACHEQUE_NAO_ENCONTRADO"));
        verifyNoInteractions(lancamentos);
    }

}
