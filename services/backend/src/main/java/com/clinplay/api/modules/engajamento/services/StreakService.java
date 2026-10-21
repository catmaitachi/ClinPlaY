package com.clinplay.api.modules.engajamento.services;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.hibernate.Hibernate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.DiaDaSequencia;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.StreakDto;
import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.repositories.AcompanhamentoRepository;
import com.clinplay.api.modules.acompanhamentos.services.LeituraDeAcompanhamentos;
import com.clinplay.api.modules.acompanhamentos.services.LeituraDeAcompanhamentos.Contexto;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.services.AcessoClinica;
import com.clinplay.api.modules.clinicas.services.Leitor;
import com.clinplay.api.modules.engajamento.models.RecordeDeStreak;
import com.clinplay.api.modules.engajamento.regras.Prescrito;
import com.clinplay.api.modules.engajamento.regras.Streak;
import com.clinplay.api.modules.engajamento.repositories.RecordeDeStreakRepository;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.shared.Formato;

import lombok.RequiredArgsConstructor;

/**
 * A sequência de dias do paciente ({@code spec/modulos/engajamento.md}, "Streak"): uma só,
 * para todas as clínicas, contada das execuções dos acompanhamentos ativos. O recorde só
 * sobe, e é gravado quando sobe.
 *
 * <p>Como o paciente pode estar em clínicas de fusos diferentes, o dia dele é o do fuso
 * padrão das clínicas; num país de um fuso só na prática, é a mesma meia-noite.
 */
@Service
@RequiredArgsConstructor
public class StreakService {

    private final AcompanhamentoRepository acompanhamentos;
    private final RecordeDeStreakRepository recordes;
    private final LeituraDeAcompanhamentos leitura;
    private final AcessoClinica acesso;
    private final Clock relogio;

    @Transactional
    public StreakDto doPaciente(UUID usuarioId) {
        Leitor leitor = Leitor.de((Usuario) Hibernate.unproxy(acesso.usuario(usuarioId)));
        List<Acompanhamento> ativos = acompanhamentos.doPaciente(usuarioId).stream().filter(Acompanhamento::isAtivo).toList();
        Contexto ctx = leitura.contexto(leitor, ativos);
        List<Prescrito> prescricoes = ativos.stream().flatMap(a -> a.getPrescricoes().stream()).map(ctx::prescrito).toList();
        LocalDate hoje = LocalDate.now(relogio.withZone(ZoneId.of(Clinica.FUSO_PADRAO)));

        RecordeDeStreak guardado = recordes.findById(usuarioId).orElseGet(() -> new RecordeDeStreak(usuarioId));
        Streak.Resultado s = Streak.calcular(hoje, guardado.getRecorde(), prescricoes);
        if (s.recorde() > guardado.getRecorde()) {
            guardado.setRecorde(s.recorde());
            guardado.setAtualizadoEm(Instant.now(relogio));
            recordes.save(guardado);
        }
        return new StreakDto(s.atual(), s.recorde(), s.dias().stream()
                .map(d -> new DiaDaSequencia(Formato.data(d.dia()), d.estado().name().toLowerCase(Locale.ROOT))).toList());
    }
}
