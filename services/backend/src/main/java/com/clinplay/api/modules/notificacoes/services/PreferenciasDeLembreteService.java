package com.clinplay.api.modules.notificacoes.services;

import java.time.DateTimeException;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.hibernate.Hibernate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.notificacoes.dtos.LembretesDtos.LembreteDaClinica;
import com.clinplay.api.modules.notificacoes.dtos.LembretesDtos.Lembretes;
import com.clinplay.api.modules.notificacoes.dtos.LembretesDtos.PedidoDaClinica;
import com.clinplay.api.modules.notificacoes.dtos.LembretesDtos.PedidoDeLembretes;
import com.clinplay.api.modules.notificacoes.models.PreferenciaDeNotificacao;
import com.clinplay.api.modules.notificacoes.repositories.PreferenciaDeNotificacaoRepository;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;

/**
 * As preferências de lembrete do paciente (RF06 da disciplina; NOT-03, NOT-P1, NOT-P2).
 *
 * <p>Duas camadas: a geral liga ou desliga tudo e guarda o horário e o fuso; a de cada
 * clínica decide se os exercícios dela entram no lembrete. O padrão é desligado nas duas,
 * e a ausência de linha é o padrão. Só o paciente configura (NOT-Q4: o profissional não
 * recebe push). As clínicas que aparecem são as dele com vínculo ativo; a escolha de uma
 * clínica de que ele saiu fica guardada, mas não aparece nem conta.
 *
 * <p>O envio (o agendador e o push, tarefas 2 a 4 do plano de notificações) não existe
 * ainda; quando entrar, ele lê estas linhas e nada aqui muda.
 */
@Service
@RequiredArgsConstructor
public class PreferenciasDeLembreteService {

    /** NOT-Q3: o padrão é 9h. */
    public static final LocalTime HORARIO_PADRAO = LocalTime.of(9, 0);
    private static final Pattern HORARIO = Pattern.compile("([01]\\d|2[0-3]):[0-5]\\d");
    private static final DateTimeFormatter HH_MM = DateTimeFormatter.ofPattern("HH:mm");

    private final PreferenciaDeNotificacaoRepository preferencias;
    private final ClinPacienteRepository pacientes;
    private final UsuarioRepository usuarios;

    @Transactional(readOnly = true)
    public Lembretes ler(UUID contaId) {
        exigirPaciente(contaId);
        return resposta(contaId, preferencias.findByContaId(contaId));
    }

    @Transactional
    public Lembretes salvar(UUID contaId, PedidoDeLembretes pedido) {
        exigirPaciente(contaId);
        PedidoDeLembretes p = pedido == null ? new PedidoDeLembretes(null, null, null, null) : pedido;
        Map<UUID, ClinPaciente> minhas = clinicasDoPaciente(contaId);
        Map<String, String> campos = new LinkedHashMap<>();

        LocalTime horario = null;
        if (p.horario() != null) {
            if (HORARIO.matcher(p.horario().trim()).matches()) {
                horario = LocalTime.parse(p.horario().trim(), HH_MM);
            } else {
                campos.put("horario", "Escolha um horário entre 00:00 e 23:59.");
            }
        }
        String fuso = null;
        if (p.fuso() != null) {
            try {
                fuso = ZoneId.of(p.fuso().trim()).getId();
            } catch (DateTimeException e) {
                campos.put("fuso", "Não reconhecemos o fuso horário do aparelho.");
            }
        }
        List<PedidoDaClinica> pedidas = p.clinicas() == null ? List.of() : p.clinicas();
        for (PedidoDaClinica c : pedidas) {
            if (c == null || id(c.clinicaId()) == null || !minhas.containsKey(id(c.clinicaId()))) {
                campos.put("clinicas", "Só dá para escolher as clínicas em que você é paciente.");
            }
        }
        if (!campos.isEmpty()) {
            throw ApiException.campos(campos);
        }

        List<PreferenciaDeNotificacao> atuais = new ArrayList<>(preferencias.findByContaId(contaId));
        PreferenciaDeNotificacao geral = linha(atuais, contaId, null);
        if (p.ligados() != null) {
            geral.setLembretesLigados(p.ligados());
        }
        if (horario != null) {
            geral.setHorario(horario);
        } else if (geral.isLembretesLigados() && geral.getHorario() == null) {
            // Ligou sem escolher: fica o padrão gravado, para o envio não ter de adivinhar.
            geral.setHorario(HORARIO_PADRAO);
        }
        if (fuso != null) {
            geral.setFuso(fuso);
        }
        preferencias.save(geral);
        for (PedidoDaClinica c : pedidas) {
            if (c.ligados() != null) {
                PreferenciaDeNotificacao daClinica = linha(atuais, contaId, id(c.clinicaId()));
                daClinica.setLembretesLigados(c.ligados());
                preferencias.save(daClinica);
            }
        }
        preferencias.flush();
        return resposta(contaId, preferencias.findByContaId(contaId));
    }

    /* ---- apoio ---- */

    private Lembretes resposta(UUID contaId, List<PreferenciaDeNotificacao> linhas) {
        Optional<PreferenciaDeNotificacao> geral = linhas.stream().filter(l -> l.getClinicaId() == null).findFirst();
        Map<UUID, Boolean> porClinica = linhas.stream().filter(l -> l.getClinicaId() != null)
                .collect(Collectors.toMap(PreferenciaDeNotificacao::getClinicaId, PreferenciaDeNotificacao::isLembretesLigados));
        List<LembreteDaClinica> clinicas = clinicasDoPaciente(contaId).values().stream()
                .map(v -> new LembreteDaClinica(v.getClinica().getId().toString(), v.getClinica().getNome(),
                        porClinica.getOrDefault(v.getClinica().getId(), false)))
                .toList();
        return new Lembretes(
                geral.map(PreferenciaDeNotificacao::isLembretesLigados).orElse(false),
                geral.map(PreferenciaDeNotificacao::getHorario).orElse(HORARIO_PADRAO).format(HH_MM),
                geral.map(PreferenciaDeNotificacao::getFuso).orElse(null),
                clinicas);
    }

    /** As clínicas em que a pessoa é paciente hoje, na ordem do nome. */
    private Map<UUID, ClinPaciente> clinicasDoPaciente(UUID contaId) {
        return pacientes.doPaciente(contaId).stream().filter(ClinPaciente::isAtivo)
                .collect(Collectors.toMap(v -> v.getClinica().getId(), Function.identity(), (a, b) -> a, LinkedHashMap::new));
    }

    private static PreferenciaDeNotificacao linha(List<PreferenciaDeNotificacao> atuais, UUID contaId, UUID clinicaId) {
        return atuais.stream().filter(l -> Objects.equals(l.getClinicaId(), clinicaId)).findFirst()
                .orElseGet(() -> {
                    PreferenciaDeNotificacao nova = new PreferenciaDeNotificacao(contaId, clinicaId);
                    atuais.add(nova);
                    return nova;
                });
    }

    private void exigirPaciente(UUID contaId) {
        Object usuario = Hibernate.unproxy(usuarios.findById(contaId).orElseThrow(ApiException::perfilNaoEncontrado));
        if (!(usuario instanceof Paciente)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "LEMBRETES_DO_PACIENTE", "Os lembretes de exercício são do paciente.");
        }
    }

    private static UUID id(String texto) {
        try {
            return texto == null ? null : UUID.fromString(texto);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

}
