package com.clinplay.api.modules.clinicas.services;

import java.time.Clock;
import java.time.LocalDate;
import java.util.UUID;

import org.hibernate.Hibernate;
import org.springframework.stereotype.Service;

import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.Tipo;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoDeAlvo;
import com.clinplay.api.modules.clinicas.models.Permissoes;
import com.clinplay.api.modules.clinicas.models.Solicitacao;
import com.clinplay.api.modules.clinicas.models.TipoVinculo;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinicas.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinicas.repositories.SolicitacaoPacienteRepository;
import com.clinplay.api.modules.clinicas.repositories.SolicitacaoProfissionalRepository;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.Usuario;

import lombok.RequiredArgsConstructor;

/**
 * O único lugar que põe alguém dentro de uma clínica, pelas duas portas: a solicitação
 * aprovada e o convite aceito. Uma porta só é o que garante que as regras (o papel decide o
 * tipo, ninguém entra duas vezes, o histórico é gravado) valem igual nas duas.
 */
@Service
@RequiredArgsConstructor
public class Vinculador {

    private final ClinPacienteRepository pacientes;
    private final ClinProfissionalRepository profissionais;
    private final SolicitacaoPacienteRepository pedidosDePaciente;
    private final SolicitacaoProfissionalRepository pedidosDeProfissional;
    private final HistoricoService historico;
    private final Clock relogio;

    /** Já tem vínculo com a clínica, ativo ou desativado. */
    public boolean jaVinculado(UUID clinicaId, Usuario usuario) {
        TipoVinculo tipo = TipoVinculo.de(usuario.getPapel());
        if (tipo == null) {
            return false;
        }
        return tipo == TipoVinculo.PACIENTE
                ? pacientes.existsByClinicaIdAndPacienteId(clinicaId, usuario.getId())
                : profissionais.existsByClinicaIdAndProfissionalId(clinicaId, usuario.getId());
    }

    /**
     * @param autor o vínculo de equipe de quem aprovou; nulo quando a própria pessoa entrou
     *              pelo convite
     * @return o id do vínculo criado
     */
    public UUID vincular(Clinica clinica, Usuario usuario, ClinProfissional autor) {
        /* `unproxy` porque o usuário pode chegar como proxy preguiçoso de `Usuario`, e um
           proxy da raiz do JOINED não é `instanceof Paciente` nem `Fisioterapeuta`. */
        Usuario real = (Usuario) Hibernate.unproxy(usuario);
        if (TipoVinculo.de(real.getPapel()) == null) {
            throw ClinicaErros.papelSemClinica();
        }
        if (jaVinculado(clinica.getId(), real)) {
            throw ClinicaErros.jaVinculado();
        }
        LocalDate hoje = LocalDate.now(relogio.withZone(clinica.zona()));

        /* Quem entra pelo convite com um pedido ainda aberto deixaria o pedido na fila para
           sempre, e alguém aprovaria uma pessoa que já está dentro. A entrada o encerra. */
        UUID vinculoId;
        TipoDeAlvo alvo;
        if (real instanceof Paciente paciente) {
            ClinPaciente vinculo = new ClinPaciente(clinica, paciente);
            vinculo.setDesde(hoje);
            vinculoId = pacientes.save(vinculo).getId();
            pedidosDePaciente.findByClinicaIdAndPacienteIdAndSituacao(clinica.getId(), real.getId(),
                    Solicitacao.Situacao.PENDENTE).forEach(s -> s.aprovar(null));
            alvo = TipoDeAlvo.PACIENTE;
        } else {
            ClinProfissional vinculo = new ClinProfissional(clinica, (Fisioterapeuta) real, Permissoes.nenhuma());
            vinculo.setDesde(hoje);
            vinculoId = profissionais.save(vinculo).getId();
            pedidosDeProfissional.findByClinicaIdAndProfissionalIdAndSituacao(clinica.getId(), real.getId(),
                    Solicitacao.Situacao.PENDENTE).forEach(s -> s.aprovar(null));
            alvo = TipoDeAlvo.PROFISSIONAL;
        }

        historico.registrar(clinica, autor, Tipo.VINCULO_APROVADO,
                autor == null ? "entrou pelo convite:" : "aprovou o vínculo de",
                new HistoricoService.Alvo(alvo, vinculoId, real.getNome()));
        return vinculoId;
    }

}
