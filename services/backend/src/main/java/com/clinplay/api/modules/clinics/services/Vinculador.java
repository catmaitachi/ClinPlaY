package com.clinplay.api.modules.clinics.services;

import java.util.EnumSet;
import java.util.UUID;

import org.hibernate.Hibernate;
import org.springframework.stereotype.Service;

import com.clinplay.api.modules.clinics.dtos.MinhaClinicaResponse;
import com.clinplay.api.modules.clinics.errors.ClinicaErros;
import com.clinplay.api.modules.clinics.models.ClinPaciente;
import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.clinics.models.EventoHistorico.Acao;
import com.clinplay.api.modules.clinics.models.EventoHistorico.Entidade;
import com.clinplay.api.modules.clinics.models.Permissoes;
import com.clinplay.api.modules.clinics.models.Solicitacao;
import com.clinplay.api.modules.clinics.models.TipoVinculo;
import com.clinplay.api.modules.clinics.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinics.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinics.repositories.SolicitacaoRepository;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.Usuario;

import lombok.RequiredArgsConstructor;

/**
 * O único lugar que põe alguém dentro de uma clínica, pelas duas portas: a solicitação
 * aprovada e o convite aceito. Uma porta só para as duas é o que garante que as regras
 * (papel decide o tipo, ninguém entra duas vezes, histórico gravado) valem igual nelas.
 */
@Service
@RequiredArgsConstructor
public class Vinculador {

    private final ClinPacienteRepository pacientes;
    private final ClinProfissionalRepository profissionais;
    private final SolicitacaoRepository solicitacoes;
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
     * @param autor quem fez a entrada acontecer (quem aprovou, ou a própria pessoa ao
     *              aceitar um convite), para o histórico
     * @param como  o fim da frase do histórico, como "pelo convite"
     */
    public MinhaClinicaResponse vincular(Clinica clinica, Usuario usuario, Usuario autor, String como) {
        /* `unproxy` porque o usuário pode chegar como proxy preguiçoso de `Usuario`
           (vindo de uma associação LAZY), e um proxy da raiz do JOINED não é
           `instanceof Paciente` nem `Fisioterapeuta`, mesmo quando a linha é. */
        Usuario real = (Usuario) Hibernate.unproxy(usuario);
        TipoVinculo tipo = TipoVinculo.de(real.getPapel());
        if (tipo == null) {
            throw ClinicaErros.papelSemClinica();
        }
        if (jaVinculado(clinica.getId(), real)) {
            throw ClinicaErros.jaVinculado();
        }

        MinhaClinicaResponse resposta;
        Entidade entidade;
        if (real instanceof Paciente paciente) {
            resposta = MinhaClinicaResponse.de(pacientes.save(new ClinPaciente(clinica, paciente)));
            entidade = Entidade.PACIENTE;
        } else {
            resposta = MinhaClinicaResponse.de(profissionais.save(
                    new ClinProfissional(clinica, (Fisioterapeuta) real, Permissoes.nenhuma())));
            entidade = Entidade.PROFISSIONAL;
        }

        /* Quem entra pelo convite com um pedido ainda aberto deixaria esse pedido na
           fila para sempre, e alguém aprovaria uma pessoa que já está dentro. A entrada
           encerra o pedido como aprovado. */
        solicitacoes.doSolicitante(real.getId(), EnumSet.of(Solicitacao.Tipo.PACIENTE, Solicitacao.Tipo.PROFISSIONAL))
                .stream()
                .filter(s -> s.isPendente() && s.getClinica().getId().equals(clinica.getId()))
                .forEach(s -> s.responder(Solicitacao.Situacao.APROVADA, null, autor));

        historico.registrar(clinica, autor, Acao.VINCULOU, entidade, real.getId(),
                real.getNome() + " entrou na clínica " + como + ".");
        return resposta;
    }

}
