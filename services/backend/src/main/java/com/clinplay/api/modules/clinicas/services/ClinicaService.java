package com.clinplay.api.modules.clinicas.services;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinicas.dtos.ClinicaRequest;
import com.clinplay.api.modules.clinicas.dtos.ClinicaResponse;
import com.clinplay.api.modules.clinicas.dtos.MinhaClinicaResponse;
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.EventoHistorico;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoEvento;
import com.clinplay.api.modules.clinicas.models.Permissoes;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinicas.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinicas.repositories.ClinicaRepository;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Usuario;

import lombok.RequiredArgsConstructor;

/** Manter a clínica (RF17) e a lista de clínicas de quem pergunta. */
@Service
@RequiredArgsConstructor
public class ClinicaService {

    private final ClinicaRepository clinicas;
    private final ClinProfissionalRepository profissionais;
    private final ClinPacienteRepository pacientes;
    private final AcessoClinica acesso;
    private final HistoricoService historico;
    private final AcompanhamentosDoVinculo acompanhamentosDoVinculo;

    /** Administrador recebe lista vazia, não erro: a tela dele só não tem o que mostrar. */
    @Transactional(readOnly = true)
    public List<MinhaClinicaResponse> minhas(UUID usuarioId) {
        Usuario usuario = acesso.usuario(usuarioId);
        return switch (usuario.getPapel()) {
            case FISIOTERAPEUTA -> profissionais.doProfissional(usuarioId).stream()
                    .map(MinhaClinicaResponse::de).toList();
            case PACIENTE -> pacientes.doPaciente(usuarioId).stream()
                    .map(MinhaClinicaResponse::de).toList();
            case ADMINISTRADOR -> List.of();
        };
    }

    /**
     * Só fisioterapeuta cria clínica, e quem cria nasce dono com todas as permissões: o
     * "Gerente Clínica" dos casos de uso. Paciente não cria porque clínica é lugar de
     * atendimento, e quem atende é a equipe.
     */
    @Transactional
    public MinhaClinicaResponse criar(UUID usuarioId, ClinicaRequest requisicao) {
        if (!(acesso.usuario(usuarioId) instanceof Fisioterapeuta criador)) {
            throw ClinicaErros.apenasProfissional();
        }
        garantirUnicos(requisicao, null);

        Clinica clinica = new Clinica();
        requisicao.aplicar(clinica);
        clinicas.save(clinica);

        ClinProfissional dono = profissionais.save(
                new ClinProfissional(clinica, criador, Permissoes.deDono()));
        historico.registrar(clinica, dono, TipoEvento.CRIOU, EventoHistorico.CLINICA,
                "Clínica " + clinica.getNome() + " criada.");
        return MinhaClinicaResponse.de(dono);
    }

    @Transactional(readOnly = true)
    public ClinicaResponse detalhar(UUID clinicaId, UUID usuarioId) {
        acesso.exigirMembro(clinicaId, usuarioId);
        return clinicas.findById(clinicaId).map(ClinicaResponse::de)
                .orElseThrow(ClinicaErros::clinicaNaoEncontrada);
    }

    @Transactional
    public ClinicaResponse atualizar(UUID clinicaId, UUID usuarioId, ClinicaRequest requisicao) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.CLINICA);
        garantirUnicos(requisicao, clinicaId);

        Clinica clinica = quem.getClinica();
        requisicao.aplicar(clinica);
        historico.registrar(clinica, quem, TipoEvento.EDITOU, EventoHistorico.CLINICA, "Dados da clínica atualizados.");
        return ClinicaResponse.de(clinica);
    }

    /**
     * Exclusão definitiva, só pelo dono. Tudo o que é da clínica sai junto pelas cascatas
     * do banco ({@code on delete cascade} em toda FK para {@code clinicas}), inclusive o
     * histórico: sem a clínica, não há quem o consulte.
     */
    @Transactional
    public void excluir(UUID clinicaId, UUID usuarioId) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        if (!quem.getPermissoes().isDono()) {
            throw ClinicaErros.apenasDonoAlteraDono();
        }
        clinicas.delete(quem.getClinica());
    }

    /** Sair por conta própria, dos dois lados. O último dono não sai (ver {@link ClinicaErros#ultimoDono}). */
    @Transactional
    public void sair(UUID clinicaId, UUID usuarioId) {
        var profissional = profissionais.buscar(clinicaId, usuarioId);
        if (profissional.isPresent()) {
            ClinProfissional vinculo = profissional.get();
            if (vinculo.getPermissoes().isDono()
                    && profissionais.countByClinicaIdAndPermissoesDonoTrue(clinicaId) <= 1) {
                throw ClinicaErros.ultimoDono();
            }
            long acompanhamentos = acompanhamentosDoVinculo.doProfissional(vinculo.getId());
            if (acompanhamentos > 0) {
                throw ClinicaErros.profissionalComAcompanhamentos(acompanhamentos);
            }
            historico.registrar(vinculo.getClinica(), null, TipoEvento.DESVINCULOU, EventoHistorico.PROFISSIONAL,
                    vinculo.getProfissional().getNome() + " saiu da clínica.");
            profissionais.delete(vinculo);
            return;
        }

        var paciente = pacientes.buscar(clinicaId, usuarioId).orElseThrow(ClinicaErros::clinicaNaoEncontrada);
        Usuario usuario = acesso.usuario(usuarioId);
        long acompanhamentos = acompanhamentosDoVinculo.doPaciente(paciente.getId());
        if (acompanhamentos > 0) {
            throw ClinicaErros.pacienteComAcompanhamentos(acompanhamentos);
        }
        historico.registrar(paciente.getClinica(), null, TipoEvento.DESVINCULOU, EventoHistorico.PACIENTE,
                usuario.getNome() + " saiu da clínica.");
        pacientes.delete(paciente);
    }

    /**
     * Tag e CNPJ são únicos; a checagem antecede o insert para a resposta dizer QUAL dos
     * dois colidiu. Sem ela, a violação chegaria ao flush como conflito genérico.
     */
    private void garantirUnicos(ClinicaRequest requisicao, UUID idAtual) {
        boolean tagUsada = idAtual == null
                ? clinicas.existsByTag(requisicao.tag())
                : clinicas.existsByTagAndIdNot(requisicao.tag(), idAtual);
        if (tagUsada) {
            throw ClinicaErros.tagEmUso();
        }
        boolean cnpjUsado = idAtual == null
                ? clinicas.existsByCnpj(requisicao.cnpj())
                : clinicas.existsByCnpjAndIdNot(requisicao.cnpj(), idAtual);
        if (cnpjUsado) {
            throw ClinicaErros.cnpjEmUso();
        }
    }

}
