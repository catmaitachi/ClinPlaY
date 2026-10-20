package com.clinplay.api.modules.clinicas.services;

import static com.clinplay.api.modules.clinicas.services.Fixtures.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.clinplay.api.modules.clinicas.dtos.PermissoesDto;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.Permissoes;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinicas.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

/**
 * Quem pode o quê dentro da clínica. O foco é a ESCALADA: cada teste de recusa aqui
 * corresponde a um jeito de alguém ganhar mais poder do que lhe deram.
 */
@ExtendWith(MockitoExtension.class)
class AcessoEPermissoesTest {

    @Mock private ClinProfissionalRepository profissionais;
    @Mock private ClinPacienteRepository pacientes;
    @Mock private UsuarioRepository usuarios;
    @Mock private AcessoClinica acesso;
    @Mock private HistoricoService historico;
    @Mock private AcompanhamentosDoVinculo acompanhamentosDoVinculo;
    @InjectMocks private MembrosService membros;

    private final Clinica clinica = clinica();

    private static PermissoesDto dto(boolean dono, boolean profissionais) {
        return new PermissoesDto(dono, false, false, profissionais, false, false, false, false);
    }

    private ClinProfissional gerenteSemPosse() {
        return vinculo(clinica, fisio("Gerente"), so(Permissao.PROFISSIONAIS));
    }

    @Test
    @DisplayName("quem não é da equipe recebe 404, e quem é mas não tem a permissão recebe 403")
    void acessoDaClinica() {
        AcessoClinica real = new AcessoClinica(profissionais, pacientes, usuarios);
        UUID estranho = UUID.randomUUID();
        when(profissionais.buscar(clinica.getId(), estranho)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> real.profissional(clinica.getId(), estranho))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "CLINICA_NAO_ENCONTRADA");

        ClinProfissional comum = vinculo(clinica, fisio("Comum"), Permissoes.nenhuma());
        when(profissionais.buscar(clinica.getId(), comum.getProfissional().getId())).thenReturn(Optional.of(comum));
        assertThatThrownBy(() -> real.exigir(clinica.getId(), comum.getProfissional().getId(), Permissao.EXERCICIOS))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "SEM_PERMISSAO");
    }

    @Test
    @DisplayName("quem gerencia a equipe sem ser dono não concede a posse a um colega")
    void naoPromoveSemSerDono() {
        ClinProfissional quem = gerenteSemPosse();
        ClinProfissional colega = vinculo(clinica, fisio("Colega"), Permissoes.nenhuma());
        when(acesso.exigir(clinica.getId(), quem.getProfissional().getId(), Permissao.PROFISSIONAIS)).thenReturn(quem);
        when(profissionais.findById(colega.getId())).thenReturn(Optional.of(colega));

        assertThatThrownBy(() -> membros.atualizarPermissoes(clinica.getId(), quem.getProfissional().getId(),
                colega.getId(), dto(true, false)))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "APENAS_DONO");
        assertThat(colega.getPermissoes().isDono()).isFalse();
    }

    @Test
    @DisplayName("quem gerencia a equipe sem ser dono não mexe nas permissões de um dono")
    void naoRebaixaDono() {
        ClinProfissional quem = gerenteSemPosse();
        ClinProfissional dono = vinculo(clinica, fisio("Dono"), Permissoes.deDono());
        when(acesso.exigir(clinica.getId(), quem.getProfissional().getId(), Permissao.PROFISSIONAIS)).thenReturn(quem);
        when(profissionais.findById(dono.getId())).thenReturn(Optional.of(dono));

        assertThatThrownBy(() -> membros.atualizarPermissoes(clinica.getId(), quem.getProfissional().getId(),
                dono.getId(), dto(true, false)))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "APENAS_DONO");
        assertThatThrownBy(() -> membros.removerProfissional(clinica.getId(), quem.getProfissional().getId(), dono.getId()))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "APENAS_DONO");
        verify(profissionais, never()).delete(any());
    }

    @Test
    @DisplayName("o último dono não abre mão da posse")
    void ultimoDonoFica() {
        ClinProfissional dono = vinculo(clinica, fisio("Dono"), Permissoes.deDono());
        when(acesso.exigir(clinica.getId(), dono.getProfissional().getId(), Permissao.PROFISSIONAIS)).thenReturn(dono);
        when(profissionais.findById(dono.getId())).thenReturn(Optional.of(dono));
        when(profissionais.countByClinicaIdAndPermissoesDonoTrue(clinica.getId())).thenReturn(1L);

        assertThatThrownBy(() -> membros.atualizarPermissoes(clinica.getId(), dono.getProfissional().getId(),
                dono.getId(), dto(false, true)))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "ULTIMO_DONO");
        assertThat(dono.getPermissoes().isDono()).isTrue();
    }

    @Test
    @DisplayName("o dono concede a posse, e com dois donos um deles pode deixá-la")
    void donoPassaPosse() {
        ClinProfissional dono = vinculo(clinica, fisio("Dono"), Permissoes.deDono());
        ClinProfissional colega = vinculo(clinica, fisio("Colega"), Permissoes.nenhuma());
        when(acesso.exigir(clinica.getId(), dono.getProfissional().getId(), Permissao.PROFISSIONAIS)).thenReturn(dono);
        when(profissionais.findById(colega.getId())).thenReturn(Optional.of(colega));

        membros.atualizarPermissoes(clinica.getId(), dono.getProfissional().getId(), colega.getId(), dto(true, false));
        assertThat(colega.getPermissoes().isDono()).isTrue();

        when(profissionais.findById(dono.getId())).thenReturn(Optional.of(dono));
        when(profissionais.countByClinicaIdAndPermissoesDonoTrue(clinica.getId())).thenReturn(2L);
        membros.atualizarPermissoes(clinica.getId(), dono.getProfissional().getId(), dono.getId(), dto(false, true));
        assertThat(dono.getPermissoes().isDono()).isFalse();
    }

    @Test
    @DisplayName("um vínculo de OUTRA clínica não é alcançável pelo id")
    void vinculoDeOutraClinica() {
        ClinProfissional quem = gerenteSemPosse();
        ClinProfissional deFora = vinculo(clinica(), fisio("Fora"), Permissoes.nenhuma());
        when(acesso.exigir(clinica.getId(), quem.getProfissional().getId(), Permissao.PROFISSIONAIS)).thenReturn(quem);
        when(profissionais.findById(deFora.getId())).thenReturn(Optional.of(deFora));

        assertThatThrownBy(() -> membros.removerProfissional(clinica.getId(), quem.getProfissional().getId(), deFora.getId()))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "MEMBRO_NAO_ENCONTRADO");
    }

    @Test
    @DisplayName("quem conduz acompanhamento não sai da equipe: passa os acompanhamentos a outra pessoa antes")
    void profissionalComAcompanhamentosNaoSai() {
        ClinProfissional dono = vinculo(clinica, fisio("Dono"), Permissoes.deDono());
        ClinProfissional colega = vinculo(clinica, fisio("Colega"), Permissoes.nenhuma());
        when(acesso.exigir(clinica.getId(), dono.getProfissional().getId(), Permissao.PROFISSIONAIS)).thenReturn(dono);
        when(profissionais.findById(colega.getId())).thenReturn(Optional.of(colega));
        when(acompanhamentosDoVinculo.doProfissional(colega.getId())).thenReturn(2L);

        assertThatThrownBy(() -> membros.removerProfissional(clinica.getId(), dono.getProfissional().getId(), colega.getId()))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "PROFISSIONAL_COM_ACOMPANHAMENTOS");
        verify(profissionais, never()).delete(any());
    }

}
