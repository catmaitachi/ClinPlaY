package com.clinplay.api.modules.pagamentos.services;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

/**
 * O {@code state} da autorização no Mercado Pago: de QUAL clínica e de QUEM é a conexão.
 *
 * <p><b>É a defesa contra CSRF na conexão da conta.</b> Sem ele, alguém iniciaria a
 * autorização com a PRÓPRIA conta do Mercado Pago e levaria o responsável de uma clínica a
 * concluí-la: o dinheiro da clínica passaria a cair na conta de quem atacou. O estado amarra
 * a conclusão à clínica e à pessoa que começaram, e o servidor recusa a conclusão feita por
 * outra pessoa ou para outra clínica.
 *
 * <p>Assinado e com prazo, e por isso sem tabela: não há nada a guardar entre o começo e o
 * fim. O prazo é de 15 minutos; o código do Mercado Pago vale 10, e um estado mais longo
 * que o código não serviria a ninguém. Reusar o estado dentro do prazo não abre nada: o
 * código que vem com ele é de uso único no Mercado Pago.
 *
 * <p>Formato: {@code base64url(clinica.usuario.expiraEm.nonce).hex(hmac)}. Nenhum dado
 * sensível: a documentação pede que o estado não carregue nada que não possa ser visto.
 */
@Component
@RequiredArgsConstructor
public class EstadoDaAutorizacao {

    static final Duration PRAZO = Duration.ofMinutes(15);

    private final CifraDeTokens cifra;
    private final Clock relogio;
    private final SecureRandom aleatorio = new SecureRandom();

    public record Origem(UUID clinicaId, UUID usuarioId) {
    }

    public String emitir(UUID clinicaId, UUID usuarioId) {
        byte[] nonce = new byte[12];
        aleatorio.nextBytes(nonce);
        String corpo = clinicaId + "." + usuarioId + "." + relogio.instant().plus(PRAZO).getEpochSecond() + "."
                + HexFormat.of().formatHex(nonce);
        String codificado = Base64.getUrlEncoder().withoutPadding().encodeToString(corpo.getBytes(StandardCharsets.UTF_8));
        return codificado + "." + HexFormat.of().formatHex(cifra.assinar(codificado.getBytes(StandardCharsets.US_ASCII)));
    }

    /** Vazio se o estado foi adulterado, está malformado ou venceu. Quem chama não precisa saber qual. */
    public Optional<Origem> verificar(String estado) {
        if (estado == null) {
            return Optional.empty();
        }
        int ponto = estado.lastIndexOf('.');
        if (ponto <= 0) {
            return Optional.empty();
        }
        String codificado = estado.substring(0, ponto);
        String assinatura = estado.substring(ponto + 1);
        byte[] esperada = HexFormat.of().formatHex(cifra.assinar(codificado.getBytes(StandardCharsets.US_ASCII)))
                .getBytes(StandardCharsets.US_ASCII);
        if (!MessageDigest.isEqual(esperada, assinatura.getBytes(StandardCharsets.US_ASCII))) {
            return Optional.empty();
        }
        try {
            String[] partes = new String(Base64.getUrlDecoder().decode(codificado), StandardCharsets.UTF_8).split("\\.");
            if (partes.length != 4) {
                return Optional.empty();
            }
            if (!relogio.instant().isBefore(Instant.ofEpochSecond(Long.parseLong(partes[2])))) {
                return Optional.empty();
            }
            return Optional.of(new Origem(UUID.fromString(partes[0]), UUID.fromString(partes[1])));
        } catch (IllegalArgumentException e) {
            return Optional.empty();
        }
    }

}
