package com.clinplay.api.modules.profiles.services;

import java.time.LocalDate;
import java.util.List;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Segunda e última etapa do encerramento de conta: apaga o que passou do prazo de
 * retenção depois de o dono ter desabilitado.
 *
 * <p>A separação entre as duas etapas é o que faz a reativação existir. Enquanto
 * {@code desabilitadoEm} está preenchido e o prazo não venceu, a linha continua legível e
 * a pessoa pode voltar atrás; quando este coletor escreve {@code deletadoEm}, o
 * {@code @SQLRestriction} de {@link Usuario} tira a linha de toda consulta JPA e não há
 * mais volta pela aplicação.
 *
 * <p><b>O que ele NÃO faz:</b> apagar a credencial no GoTrue. Isso exige a
 * {@code service_role} key do Supabase, que ainda não está no backend, e sem ela o perfil
 * some do schema {@code clinplay} enquanto o login continua existindo em
 * {@code auth.users}. A FK com {@code on delete cascade} descrita no CLAUDE.md resolve o
 * sentido inverso (apagar a credencial leva o perfil junto), não este.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ColetorDeContas {

    private final UsuarioRepository usuarios;

    /**
     * Uma vez por dia, de madrugada. O prazo é de anos, então a frequência não precisa ser
     * fina: o que importa é que exista uma passagem regular, e não que ela aconteça no
     * minuto em que o prazo vence.
     *
     * <p>Rodar em duas instâncias ao mesmo tempo é inofensivo. A consulta não enxerga o
     * que já foi marcado, então a segunda passagem encontra a lista vazia — não é preciso
     * lock distribuído para uma operação que se torna sua própria condição de parada.
     */
    @Scheduled(cron = "${clinplay.coletor.cron:0 0 3 * * *}")
    @Transactional
    public void apagarContasVencidas() {
        LocalDate limite = LocalDate.now().minus(Usuario.RETENCAO_APOS_DESABILITAR);
        List<Usuario> vencidas = usuarios.findByDesabilitadoEmLessThanEqual(limite);

        if (vencidas.isEmpty()) {
            return;
        }

        LocalDate hoje = LocalDate.now();
        vencidas.forEach(usuario -> usuario.setDeletadoEm(hoje));

        /* Em nível de INFO de propósito: é a única pista de que contas sumiram, e o
           volume é baixo por natureza. Sem ela, uma exclusão em massa causada por um
           prazo mal configurado passaria despercebida. */
        log.info("Coletor: {} conta(s) desabilitada(s) antes de {} foram apagadas.",
                vencidas.size(), limite);
    }

}
