package com.clinplay.api.modules.payroll.controllers;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.payroll.services.ContrachequeService;

import lombok.RequiredArgsConstructor;

/**
 * O contracheque em PDF (RF29), um por colaborador e por mês.
 *
 * <p>Sem {@code produces} no mapeamento, de propósito: uma recusa (sem permissão, de outra
 * clínica) sai como o JSON de erro de sempre, e um {@code produces = application/pdf}
 * faria o Spring recusar esse JSON a quem pediu PDF.
 */
@RestController
@RequestMapping("/api/clinicas/{clinicaId}/contracheques/{contrachequeId}")
@RequiredArgsConstructor
public class ContrachequeController {

    private final ContrachequeService contracheques;

    /**
     * {@code no-store} porque é salário: nem o navegador nem um proxy no caminho devem
     * guardar uma cópia do documento.
     */
    @GetMapping("/pdf")
    ResponseEntity<byte[]> pdf(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID contrachequeId) {
        ContrachequeService.Documento documento = contracheques.pdf(clinicaId, UsuarioAutenticado.id(jwt), contrachequeId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(documento.nomeDoArquivo(), StandardCharsets.UTF_8).build().toString())
                .cacheControl(CacheControl.noStore())
                .body(documento.conteudo());
    }

}
