package com.clinplay.api.modules.profiles.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.SessaoAutenticada;
import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.profiles.dtos.AtualizarPerfilRequest;
import com.clinplay.api.modules.profiles.dtos.CriarPerfilRequest;
import com.clinplay.api.modules.profiles.dtos.PerfilResponse;
import com.clinplay.api.modules.profiles.dtos.PreferenciasDto;
import com.clinplay.api.modules.profiles.services.ConfirmacaoDoTelefone;
import com.clinplay.api.modules.profiles.services.PerfilService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class PerfilController {

    private final PerfilService perfis;
    private final ConfirmacaoDoTelefone confirmacao;

    /** Provisionamento do perfil, logo após o signup no Supabase. */
    @PostMapping("/perfil")
    ResponseEntity<PerfilResponse> criar(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CriarPerfilRequest requisicao) {

        PerfilResponse perfil = perfis.criar(
                UsuarioAutenticado.id(jwt), UsuarioAutenticado.email(jwt), requisicao);

        return ResponseEntity.status(HttpStatus.CREATED).body(perfil);
    }

    /**
     * O e-mail vai junto do id, e não é enfeite: quem manda nele é o GoTrue, e a coluna
     * de {@code clinplay.usuarios} é um espelho que precisa ser reconciliado a cada
     * leitura. Ver {@code PerfilService#sincronizarEmail}.
     */
    @GetMapping("/me")
    PerfilResponse eu(@AuthenticationPrincipal Jwt jwt) {
        return perfis.buscar(UsuarioAutenticado.id(jwt), UsuarioAutenticado.email(jwt));
    }

    @PutMapping("/me")
    PerfilResponse atualizar(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody AtualizarPerfilRequest requisicao) {

        return perfis.atualizar(
                UsuarioAutenticado.id(jwt), UsuarioAutenticado.email(jwt), requisicao);
    }

    /**
     * Troca as preferências de apresentação. Substitui o conjunto inteiro, como o
     * {@code PUT /api/me} faz com o perfil.
     */
    @PutMapping("/me/preferencias")
    PreferenciasDto atualizarPreferencias(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody PreferenciasDto requisicao) {

        return perfis.atualizarPreferencias(UsuarioAutenticado.id(jwt), requisicao);
    }

    /**
     * Desabilita a própria conta. Não é exclusão: o usuário não exclui a conta dele neste
     * produto, e o que apaga de verdade é o coletor, depois do prazo de retenção.
     *
     * <p>É {@code POST} e não {@code DELETE} justamente por isso — o verbo diria que a
     * coisa deixou de existir, e ela continua lá, reativável.
     */
    @PostMapping("/me/desabilitar")
    PerfilResponse desabilitar(@AuthenticationPrincipal Jwt jwt) {
        return perfis.desabilitar(UsuarioAutenticado.id(jwt), SessaoAutenticada.id(jwt));
    }

    /**
     * Manda o código de 6 dígitos ao telefone do perfil, pelo WhatsApp (NOT-L1). Responde
     * se a mensagem saiu, até quando o código vale e quando dá para pedir outro.
     */
    @PostMapping("/me/telefone/codigo")
    ConfirmacaoDoTelefone.CodigoEnviado pedirCodigo(@AuthenticationPrincipal Jwt jwt) {
        return confirmacao.pedir(UsuarioAutenticado.id(jwt));
    }

    @PostMapping("/me/telefone/confirmar")
    PerfilResponse confirmarTelefone(@AuthenticationPrincipal Jwt jwt,
            @RequestBody(required = false) ConfirmacaoDoTelefone.PedidoDeConfirmacao pedido) {
        return confirmacao.confirmar(UsuarioAutenticado.id(jwt), pedido);
    }

    /** Volta atrás enquanto o prazo não venceu. Alcançável por {@code ROLE_INATIVO}. */
    @PostMapping("/me/reativar")
    PerfilResponse reativar(@AuthenticationPrincipal Jwt jwt) {
        return perfis.reativar(UsuarioAutenticado.id(jwt));
    }

}
