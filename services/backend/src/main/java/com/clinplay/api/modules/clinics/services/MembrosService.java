package com.clinplay.api.modules.clinics.services;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinics.dtos.PacienteMembroResponse;
import com.clinplay.api.modules.clinics.dtos.PermissoesDto;
import com.clinplay.api.modules.clinics.dtos.ProfissionalMembroResponse;
import com.clinplay.api.modules.clinics.errors.ClinicaErros;
import com.clinplay.api.modules.clinics.models.ClinPaciente;
import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.EventoHistorico;
import com.clinplay.api.modules.clinics.models.EventoHistorico.TipoEvento;
import com.clinplay.api.modules.clinics.models.Permissoes;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinics.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.shared.Busca;
import com.clinplay.api.modules.shared.dtos.Pagina;
import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;

/** Pacientes e equipe da clínica (RF15 e RF16), do lado de quem gerencia. */
@Service
@RequiredArgsConstructor
public class MembrosService {

    private final ClinPacienteRepository pacientes;
    private final ClinProfissionalRepository profissionais;
    private final AcessoClinica acesso;
    private final HistoricoService historico;
    private final TratamentosDoVinculo tratamentosDoVinculo;

    /**
     * Qualquer pessoa da equipe lista os pacientes: é de onde sai o paciente de um
     * tratamento novo. Paciente não lista outros pacientes, porque a consulta exige
     * vínculo de EQUIPE.
     */
    @Transactional(readOnly = true)
    public Pagina<PacienteMembroResponse> pacientes(UUID clinicaId, UUID usuarioId, String busca,
            int pagina, int porPagina) {
        if (pagina < 0 || porPagina < 1 || porPagina > 100 || busca.length() > 100) {
            throw ApiException.dadosInvalidos("Confira a busca e a paginação.");
        }
        acesso.profissional(clinicaId, usuarioId);
        return Pagina.de(pacientes.buscarNaClinica(clinicaId, Busca.termoLike(busca),
                        PageRequest.of(pagina, porPagina, Sort.by("paciente.nome")))
                .map(PacienteMembroResponse::de), pagina, porPagina);
    }

    @Transactional
    public void removerPaciente(UUID clinicaId, UUID usuarioId, UUID vinculoId) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.PACIENTES);
        ClinPaciente alvo = pacientes.daClinica(clinicaId, vinculoId)
                .orElseThrow(ClinicaErros::membroNaoEncontrado);
        long tratamentos = tratamentosDoVinculo.doPaciente(alvo.getId());
        if (tratamentos > 0) {
            throw ClinicaErros.pacienteComTratamentos(tratamentos);
        }
        historico.registrar(quem.getClinica(), quem, TipoEvento.DESVINCULOU, EventoHistorico.PACIENTE,
                alvo.getPaciente().getNome() + " foi desvinculado da clínica.");
        pacientes.delete(alvo);
    }

    @Transactional(readOnly = true)
    public List<ProfissionalMembroResponse> profissionais(UUID clinicaId, UUID usuarioId) {
        acesso.profissional(clinicaId, usuarioId);
        return profissionais.daClinica(clinicaId).stream().map(ProfissionalMembroResponse::de).toList();
    }

    /**
     * Três travas, nesta ordem, e cada uma fecha uma escalada de privilégio diferente:
     *
     * <ol>
     *   <li>quem não é dono não mexe nas permissões de um dono, senão quem gerencia a
     *       equipe tiraria o dono da própria clínica;</li>
     *   <li>quem não é dono não concede nem retira posse, senão ele se promoveria por
     *       intermédio de um colega;</li>
     *   <li>o último dono não perde a posse (ver {@link ClinicaErros#ultimoDono}).</li>
     * </ol>
     */
    @Transactional
    public ProfissionalMembroResponse atualizarPermissoes(UUID clinicaId, UUID usuarioId, UUID vinculoId,
            PermissoesDto novas) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.PROFISSIONAIS);
        ClinProfissional alvo = alvo(clinicaId, vinculoId);
        Permissoes depois = novas.paraModelo();
        boolean quemEhDono = quem.getPermissoes().isDono();

        if (alvo.getPermissoes().isDono() && !quemEhDono) {
            throw ClinicaErros.apenasDonoAlteraDono();
        }
        if (alvo.getPermissoes().isDono() != depois.isDono() && !quemEhDono) {
            throw ClinicaErros.apenasDonoAlteraDono();
        }
        if (alvo.getPermissoes().isDono() && !depois.isDono()
                && profissionais.countByClinicaIdAndPermissoesDonoTrue(clinicaId) <= 1) {
            throw ClinicaErros.ultimoDono();
        }

        alvo.setPermissoes(depois);
        historico.registrar(quem.getClinica(), quem, TipoEvento.EDITOU, EventoHistorico.PROFISSIONAL,
                "Permissões de " + alvo.getProfissional().getNome() + " alteradas.");
        return ProfissionalMembroResponse.de(alvo);
    }

    @Transactional
    public void removerProfissional(UUID clinicaId, UUID usuarioId, UUID vinculoId) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.PROFISSIONAIS);
        ClinProfissional alvo = alvo(clinicaId, vinculoId);

        if (alvo.getPermissoes().isDono()) {
            if (!quem.getPermissoes().isDono()) {
                throw ClinicaErros.apenasDonoAlteraDono();
            }
            if (profissionais.countByClinicaIdAndPermissoesDonoTrue(clinicaId) <= 1) {
                throw ClinicaErros.ultimoDono();
            }
        }

        long tratamentos = tratamentosDoVinculo.doProfissional(alvo.getId());
        if (tratamentos > 0) {
            throw ClinicaErros.profissionalComTratamentos(tratamentos);
        }
        historico.registrar(quem.getClinica(), quem, TipoEvento.DESVINCULOU, EventoHistorico.PROFISSIONAL,
                alvo.getProfissional().getNome() + " foi removido da equipe.");
        profissionais.delete(alvo);
    }

    private ClinProfissional alvo(UUID clinicaId, UUID vinculoId) {
        return profissionais.findById(vinculoId)
                .filter(cp -> cp.getClinica().getId().equals(clinicaId))
                .orElseThrow(ClinicaErros::membroNaoEncontrado);
    }

}
