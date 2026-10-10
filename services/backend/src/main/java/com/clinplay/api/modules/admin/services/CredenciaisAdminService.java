package com.clinplay.api.modules.admin.services;

import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import com.clinplay.api.modules.shared.errors.ApiException;

/** A chave administrativa nunca atravessa a API nem chega ao cliente. */
@Service
public class CredenciaisAdminService {
    private final RestClient cliente;
    private final String chave;
    private final String destino;

    public CredenciaisAdminService(@Value("${SUPABASE_URL}") String url,
            @Value("${SUPABASE_SECRET_KEY:}") String chave,
            @Value("${ADMIN_AUTH_REDIRECT_URL:http://localhost:5173/redefinir-senha}") String destino) {
        this.chave = chave;
        this.destino = destino;
        var factory = new JdkClientHttpRequestFactory(java.net.http.HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10)).build());
        factory.setReadTimeout(Duration.ofSeconds(20));
        var builder = RestClient.builder().baseUrl(url + "/auth/v1")
                .requestFactory(factory).defaultHeader("apikey", chave);
        if (chave.startsWith("eyJ")) builder.defaultHeader("Authorization", "Bearer " + chave);
        this.cliente = builder.build();
    }

    public boolean configuradas() { return !chave.isBlank(); }

    public UUID convidar(String email, Map<String, Object> dados) {
        exigirConfiguracao();
        try {
            Map<?, ?> usuario = cliente.post().uri(b -> b.path("/invite")
                    .queryParam("redirect_to", destino).build())
                    .body(Map.of("email", email, "data", dados)).retrieve().body(Map.class);
            if (usuario == null || usuario.get("id") == null) throw falha();
            return UUID.fromString(usuario.get("id").toString());
        } catch (RestClientException e) { throw falha(); }
    }

    public void recuperar(String email) {
        exigirConfiguracao();
        try {
            cliente.post().uri(b -> b.path("/recover").queryParam("redirect_to", destino).build())
                    .body(Map.of("email", email)).retrieve().toBodilessEntity();
        } catch (RestClientException e) { throw falha(); }
    }

    private void exigirConfiguracao() {
        if (!configuradas()) throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                "CREDENCIAIS_ADMIN_INDISPONIVEIS", "Criação de contas e recuperação de senha estão indisponíveis. Contate o responsável pelo sistema.");
    }

    private ApiException falha() {
        return new ApiException(HttpStatus.BAD_GATEWAY, "CREDENCIAIS_ADMIN_FALHOU",
                "Não foi possível enviar o e-mail. Confira o endereço e tente novamente.");
    }
}
