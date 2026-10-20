package com.clinplay.api.modules.clinicas.services;

import java.util.UUID;

import org.hibernate.Hibernate;
import org.springframework.stereotype.Service;

import com.clinplay.api.modules.clinicas.dtos.MinhaClinicaResponse;
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.EventoHistorico;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoEvento;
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
 * aprovada e o convite aceito. Uma porta só é o que garante que as regras (papel decide o
 * tipo, ninguém entra duas vezes, histórico gravado) valem igual nas duas.
 */
@Service
@RequiredArgsConstructor
public class Vinculador {

    private final ClinPacienteRepository pacientes;
    private final ClinProfissionalRepository profissionais;
    private final SolicitacaoPacienteRepository pedidosDePaciente;
    private final SolicitacaoProfissionalRepository pedidosDeProfissional;
    private final HistoricoService historico;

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
     *              por convite (ver {@link EventoHistorico})
     * @param como  o fim da frase do histórico, como "pelo convite"
     */
    public MinhaClinicaResponse vincular(Clinica clinica, Usuario usuario, ClinProfissional autor, String como) {
        /* `unproxy` porque o usuário pode chegar como proxy preguiçoso de `Usuario`, e um
           proxy da raiz do JOINED não é `instanceof Paciente` nem `Fisioterapeuta`. */
        Usuario real = (Usuario) Hibernate.unproxy(usuario);
        TipoVinculo tipo = TipoVinculo.de(real.getPapel());
        if (tipo == null) {
            throw ClinicaErros.papelSemClinica();
        }
        if (jaVinculado(clinica.getId(), real)) {
            throw ClinicaErros.jaVinculado();
        }

        /* Quem entra pelo convite com um pedido ainda aberto deixaria o pedido na fila para
           sempre, e alguém aprovaria uma pessoa que já está dentro. A entrada o encerra. */
        MinhaClinicaResponse resposta;
        String entidade;
        if (real instanceof Paciente paciente) {
            resposta = MinhaClinicaResponse.de(pacientes.save(new ClinPaciente(clinica, paciente)));
            pedidosDePaciente.findByClinicaIdAndPacienteIdAndSituacao(clinica.getId(), real.getId(),
                    Solicitacao.Situacao.PENDENTE).forEach(s -> s.aprovar(null));
            entidade = EventoHistorico.PACIENTE;
        } else {
            resposta = MinhaClinicaResponse.de(profissionais.save(
                    new ClinProfissional(clinica, (Fisioterapeuta) real, Permissoes.nenhuma())));
            pedidosDeProfissional.findByClinicaIdAndProfissionalIdAndSituacao(clinica.getId(), real.getId(),
                    Solicitacao.Situacao.PENDENTE).forEach(s -> s.aprovar(null));
            entidade = EventoHistorico.PROFISSIONAL;
        }

        historico.registrar(clinica, autor, TipoEvento.VINCULOU, entidade, real.getNome() + " entrou na clínica " + como + ".");
        return resposta;
    }

}
