package com.clinplay.api.modules.pagamentos.services;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;

import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import lombok.extern.slf4j.Slf4j;

/**
 * Cifra os tokens do Mercado Pago antes de irem para o banco, e assina o {@code state} do
 * OAuth. Uma chave só, vinda de {@code PAGAMENTOS_CHAVE_CIFRA} (32 bytes em base64:
 * {@code openssl rand -base64 32}).
 *
 * <p>AES-256-GCM, com IV aleatório de 12 bytes por cifragem, gravado junto do texto
 * cifrado. O GCM autentica: um token alterado no banco não decifra para lixo silencioso,
 * ele FALHA, e a conta pede reconexão.
 *
 * <p><b>Trocar a chave invalida todos os tokens guardados</b>: as clínicas precisam
 * reconectar. É o preço de não guardar a chave antiga, e é o comportamento certo para uma
 * chave que vazou.
 *
 * <p>Chave ausente ou malformada não derruba a subida: registra o erro e deixa o módulo sem
 * pagamentos, como quem não configurou o Mercado Pago. Derrubar o backend inteiro por
 * causa de uma variável de pagamento tiraria do ar o que não tem nada a ver com dinheiro.
 */
@Slf4j
@Component
public class CifraDeTokens {

    private static final int IV = 12;
    private static final int TAG_BITS = 128;

    private final SecretKeySpec chave;
    private final SecretKeySpec chaveDeAssinatura;
    private final SecureRandom aleatorio = new SecureRandom();

    public CifraDeTokens(@Value("${PAGAMENTOS_CHAVE_CIFRA:}") String base64) {
        byte[] bytes = decodificar(base64.trim());
        if (bytes != null && bytes.length == 32) {
            this.chave = new SecretKeySpec(bytes, "AES");
            this.chaveDeAssinatura = new SecretKeySpec(derivar(bytes, "clinplay/estado-oauth"), "HmacSHA256");
        } else {
            if (!base64.isBlank()) {
                log.error("PAGAMENTOS_CHAVE_CIFRA precisa ter 32 bytes em base64 (openssl rand -base64 32). Pagamentos ficam indisponíveis.");
            }
            this.chave = null;
            this.chaveDeAssinatura = null;
        }
    }

    public boolean configurada() {
        return chave != null;
    }

    public String cifrar(String texto) {
        exigir();
        try {
            byte[] iv = new byte[IV];
            aleatorio.nextBytes(iv);
            Cipher cifra = Cipher.getInstance("AES/GCM/NoPadding");
            cifra.init(Cipher.ENCRYPT_MODE, chave, new GCMParameterSpec(TAG_BITS, iv));
            byte[] cifrado = cifra.doFinal(texto.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(ByteBuffer.allocate(IV + cifrado.length).put(iv).put(cifrado).array());
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Não foi possível cifrar.", e);
        }
    }

    /** Falha (e não devolve lixo) se o texto foi alterado ou cifrado com outra chave. */
    public String decifrar(String base64) {
        exigir();
        try {
            byte[] tudo = Base64.getDecoder().decode(base64);
            Cipher cifra = Cipher.getInstance("AES/GCM/NoPadding");
            cifra.init(Cipher.DECRYPT_MODE, chave, new GCMParameterSpec(TAG_BITS, tudo, 0, IV));
            return new String(cifra.doFinal(tudo, IV, tudo.length - IV), StandardCharsets.UTF_8);
        } catch (GeneralSecurityException | IllegalArgumentException e) {
            throw new TokenIlegivel();
        }
    }

    /** HMAC-SHA256 com uma chave DERIVADA, nunca a da cifra: a mesma chave em dois usos é o erro clássico. */
    public byte[] assinar(byte[] mensagem) {
        exigir();
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(chaveDeAssinatura);
            return mac.doFinal(mensagem);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Não foi possível assinar.", e);
        }
    }

    private void exigir() {
        if (chave == null) {
            throw new IllegalStateException("PAGAMENTOS_CHAVE_CIFRA não configurada.");
        }
    }

    private static byte[] decodificar(String base64) {
        if (base64.isEmpty()) {
            return null;
        }
        try {
            return Base64.getDecoder().decode(base64);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static byte[] derivar(byte[] chave, String rotulo) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(chave, "HmacSHA256"));
            return mac.doFinal(rotulo.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("HMAC-SHA256 indisponível na JVM.", e);
        }
    }

    /** O token guardado não decifra: foi alterado, ou a chave mudou. A conta precisa ser reconectada. */
    public static class TokenIlegivel extends RuntimeException {
        public TokenIlegivel() {
            super("O token guardado não pôde ser decifrado.");
        }
    }

}
