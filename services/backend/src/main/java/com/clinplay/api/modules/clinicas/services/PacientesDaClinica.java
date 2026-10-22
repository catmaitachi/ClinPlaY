package com.clinplay.api.modules.clinicas.services;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;

/**
 * O paciente da clínica sem conta (CLI-L1, 22/10/2026): quem o profissional cadastra só com
 * nome e contato, ao marcar uma consulta ou criar um acompanhamento, e que fica na clínica
 * para ser usado de novo.
 *
 * <p>Um lugar só para conferir e cadastrar, para a agenda e o acompanhamento aceitarem o
 * mesmo nome e o mesmo contato, com as mesmas mensagens de erro (chaves {@code paciente} e
 * {@code contato}).
 */
@Service
@RequiredArgsConstructor
public class PacientesDaClinica {

    public static final int NOME_MAXIMO = 120;
    private static final Pattern EMAIL = Pattern.compile("[^\\s@]+@[^\\s@]+\\.[^\\s@]+");

    private final ClinPacienteRepository pacientes;
    private final AcessoClinica acesso;
    private final Clock relogio;

    /** O que a tela manda: nome e pelo menos um contato. */
    public record NovoPaciente(String nome, String telefone, String email) {
    }

    /** Nome e contato já normalizados: telefone só com dígitos, e-mail em minúsculas, vazio vira nulo. */
    public record Contato(String nome, String telefone, String email) {
    }

    /**
     * Normaliza e confere. Os erros vão para {@code campos}; com algum erro, devolve nulo.
     */
    public static Contato conferir(NovoPaciente novo, Map<String, String> campos) {
        if (novo == null) {
            campos.put("paciente", "Escolha o paciente.");
            return null;
        }
        String nome = novo.nome() == null ? "" : novo.nome().trim().replaceAll("\\s+", " ");
        String telefone = novo.telefone() == null ? "" : novo.telefone().replaceAll("\\D", "");
        String email = novo.email() == null ? "" : novo.email().trim().toLowerCase(Locale.ROOT);
        int antes = campos.size();
        if (nome.length() < 2) {
            campos.put("paciente", "Escreva o nome do paciente.");
        } else if (nome.length() > NOME_MAXIMO) {
            campos.put("paciente", "Use até 120 letras no nome.");
        }
        if (telefone.isEmpty() && email.isEmpty()) {
            campos.put("contato", "Informe um telefone ou um e-mail.");
        } else if (!telefone.isEmpty() && (telefone.length() < 10 || telefone.length() > 13)) {
            campos.put("contato", "Confira o telefone, com o DDD.");
        } else if (!email.isEmpty() && (email.length() > 254 || !EMAIL.matcher(email).matches())) {
            campos.put("contato", "Confira o e-mail.");
        }
        if (campos.size() > antes) {
            return null;
        }
        return new Contato(nome, telefone.isEmpty() ? null : telefone, email.isEmpty() ? null : email);
    }

    /**
     * O paciente sem conta com este contato: o que já existe na clínica com o mesmo telefone
     * ou e-mail (CLI-A16), ou um novo. Quem já existe ganha o contato que faltava, se não for
     * de outro paciente.
     */
    @Transactional
    public ClinPaciente semConta(Clinica clinica, Contato contato) {
        Optional<ClinPaciente> existente = existente(clinica, contato);
        if (existente.isPresent()) {
            ClinPaciente cp = existente.get();
            if (cp.getTelefone() == null && contato.telefone() != null
                    && pacientes.semContaPorTelefone(clinica.getId(), contato.telefone()).isEmpty()) {
                cp.setTelefone(contato.telefone());
            }
            if (cp.getEmail() == null && contato.email() != null
                    && pacientes.semContaPorEmail(clinica.getId(), contato.email()).isEmpty()) {
                cp.setEmail(contato.email());
            }
            if (!cp.isAtivo()) {
                cp.setAtivo(true);
            }
            return cp;
        }
        ClinPaciente novo = ClinPaciente.semConta(clinica, contato.nome(), contato.telefone(), contato.email());
        novo.setDesde(LocalDate.now(relogio.withZone(clinica.zona())));
        novo.setCriadoEm(relogio.instant());
        return pacientes.save(novo);
    }

    /**
     * A rota de editar o contato: qualquer profissional ativo da clínica (o contato só serve
     * para o convite, e ninguém entra sem aceitá-lo).
     */
    @Transactional
    public void editarContato(UUID clinicaId, UUID usuarioId, UUID vinculoId, NovoPaciente pedido) {
        acesso.profissional(clinicaId, usuarioId);
        ClinPaciente cp = pacientes.daClinica(clinicaId, vinculoId).orElseThrow(ClinicaErros::vinculoNaoEncontrado);
        Map<String, String> campos = new java.util.LinkedHashMap<>();
        Contato contato = conferir(pedido, campos);
        if (contato != null) {
            editar(cp, contato, campos);
        }
        if (!campos.isEmpty()) {
            throw ApiException.campos(campos);
        }
    }

    /**
     * Troca nome e contato de um paciente sem conta. Um contato que já é de outro paciente sem
     * conta da clínica é recusado, para não nascer duplicata pela edição.
     */
    @Transactional
    public void editar(ClinPaciente cp, Contato contato, Map<String, String> campos) {
        if (!cp.isSemConta()) {
            campos.put("paciente", "Quem tem conta muda os próprios dados no perfil.");
            return;
        }
        if (contato.telefone() != null && pacientes.semContaPorTelefone(cp.getClinica().getId(), contato.telefone())
                .filter(o -> !o.getId().equals(cp.getId())).isPresent()) {
            campos.put("contato", "Este telefone já é de outro paciente da clínica.");
            return;
        }
        if (contato.email() != null && pacientes.semContaPorEmail(cp.getClinica().getId(), contato.email())
                .filter(o -> !o.getId().equals(cp.getId())).isPresent()) {
            campos.put("contato", "Este e-mail já é de outro paciente da clínica.");
            return;
        }
        cp.setNome(contato.nome());
        cp.setTelefone(contato.telefone());
        cp.setEmail(contato.email());
    }

    private Optional<ClinPaciente> existente(Clinica clinica, Contato contato) {
        Optional<ClinPaciente> pelo = contato.telefone() == null ? Optional.empty()
                : pacientes.semContaPorTelefone(clinica.getId(), contato.telefone());
        if (pelo.isEmpty() && contato.email() != null) {
            pelo = pacientes.semContaPorEmail(clinica.getId(), contato.email());
        }
        return pelo;
    }
}
