package com.clinplay.api.modules.agenda.services;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

import org.hibernate.Hibernate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.AcompanhamentoDto;
import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.repositories.AcompanhamentoRepository;
import com.clinplay.api.modules.acompanhamentos.services.AcompanhamentoService;
import com.clinplay.api.modules.acompanhamentos.services.LeituraDeAcompanhamentos;
import com.clinplay.api.modules.acompanhamentos.services.LeituraDeAcompanhamentos.Contexto;
import com.clinplay.api.modules.agenda.models.Consulta;
import com.clinplay.api.modules.agenda.repositories.ConsultaRepository;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.ConsultaDaAgenda;
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.services.AcessoClinica;
import com.clinplay.api.modules.clinicas.services.Leitor;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;

/**
 * Marcar a próxima consulta de um acompanhamento, pela agenda ou pela tela dele: o
 * profissional que o conduz, com o acompanhamento ativo, de hoje em diante e sem sobrepor
 * outra consulta dele (AGE-A01). Marcar com uma consulta já marcada troca a data dela.
 */
@Service
@RequiredArgsConstructor
public class AgendaService {

    private static final Pattern DATA = Pattern.compile("\\d{4}-\\d{2}-\\d{2}");
    private static final Pattern HORA = Pattern.compile("([01]\\d|2[0-3]):[0-5]\\d");

    private final AcompanhamentoRepository acompanhamentos;
    private final ConsultaRepository consultas;
    private final AcessoClinica acesso;
    private final LeituraDeAcompanhamentos leitura;
    private final AcompanhamentoService acompanhamentoService;

    public record PedidoDeConsulta(String pacienteVinculoId, String data, String hora) {
    }

    /** Pela agenda: o acompanhamento ativo do profissional com aquele paciente. */
    @Transactional
    public ConsultaDaAgenda marcar(UUID clinicaId, UUID usuarioId, PedidoDeConsulta pedido) {
        acesso.profissional(clinicaId, usuarioId);
        String vinculo = pedido == null ? null : pedido.pacienteVinculoId();
        Acompanhamento a = acompanhamentos.daClinica(clinicaId).stream()
                .filter(x -> x.isAtivo() && x.getClinProfissional().getProfissional().getId().equals(usuarioId)
                        && x.getClinPaciente().getId().toString().equals(vinculo))
                .findFirst().orElseThrow(ClinicaErros::vinculoNaoEncontrado);
        agendar(a, usuarioId, pedido);
        Contexto ctx = leitura.contexto(leitor(usuarioId), List.of(a));
        return ctx.consulta(a);
    }

    /** Pela tela do acompanhamento: só o profissional dele, e só com ele ativo. */
    @Transactional
    public AcompanhamentoDto alterar(UUID usuarioId, UUID acompanhamentoId, PedidoDeConsulta pedido) {
        Acompanhamento a = acompanhamentos.porId(acompanhamentoId).orElseThrow(ClinicaErros::acompanhamentoNaoEncontrado);
        Contexto ctx = leitura.contexto(leitor(usuarioId), List.of(a));
        if (!ctx.acessivel(a)) {
            throw ClinicaErros.acompanhamentoNaoEncontrado();
        }
        if (!ctx.meu(a)) {
            throw ClinicaErros.semPermissao("Só quem conduz o acompanhamento marca a consulta.");
        }
        if (!a.isAtivo()) {
            throw ClinicaErros.situacaoInvalida("Só um acompanhamento ativo tem consulta.");
        }
        agendar(a, usuarioId, pedido);
        return acompanhamentoService.detalhe(usuarioId, acompanhamentoId);
    }

    private void agendar(Acompanhamento a, UUID profissionalId, PedidoDeConsulta pedido) {
        LocalDate hoje = leitura.hoje(a.getClinica());
        Map<String, String> campos = new LinkedHashMap<>();
        LocalDate dia = null;
        LocalTime hora = null;
        String data = pedido == null ? null : pedido.data();
        String horario = pedido == null ? null : pedido.hora();
        try {
            if (data == null || !DATA.matcher(data).matches()) {
                campos.put("data", "Escolha o dia.");
            } else {
                dia = LocalDate.parse(data);
                if (dia.isBefore(hoje)) {
                    campos.put("data", "Escolha hoje ou um dia à frente.");
                }
            }
        } catch (DateTimeParseException e) {
            campos.put("data", "Escolha o dia.");
        }
        if (horario == null || !HORA.matcher(horario).matches()) {
            campos.put("hora", "Escolha o horário.");
        } else {
            hora = LocalTime.parse(horario);
        }
        if (!campos.isEmpty()) {
            throw ApiException.campos(campos);
        }
        final LocalTime h = hora;
        boolean sobrepoe = consultas.doProfissionalNoDia(profissionalId, dia).stream()
                .filter(c -> !c.getAcompanhamento().getId().equals(a.getId()))
                .anyMatch(c -> Math.abs(minutos(c.getHora()) - minutos(h)) < Consulta.DURACAO_MINUTOS);
        if (sobrepoe) {
            throw ClinicaErros.consultaSobreposta();
        }
        Optional<Consulta> proxima = consultas.deAcompanhamentos(List.of(a.getId())).stream()
                .filter(c -> !c.getDia().isBefore(hoje)).findFirst();
        if (proxima.isPresent()) {
            proxima.get().setDia(dia);
            proxima.get().setHora(hora);
        } else {
            consultas.save(new Consulta(a, dia, hora));
        }
        consultas.flush();
    }

    private static int minutos(LocalTime hora) {
        return hora.getHour() * 60 + hora.getMinute();
    }

    private Leitor leitor(UUID usuarioId) {
        return Leitor.de((Usuario) Hibernate.unproxy(acesso.usuario(usuarioId)));
    }
}
