package com.clinplay.api.modules.coupons.services;

import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import com.clinplay.api.modules.coupons.dtos.*;
import com.clinplay.api.modules.coupons.models.Cupom;
import com.clinplay.api.modules.coupons.repositories.CupomRepository;
import com.clinplay.api.modules.shared.errors.ApiException;
import lombok.RequiredArgsConstructor;

@Service @RequiredArgsConstructor
public class CupomAdminService {
    private final CupomRepository cupons;
    @Transactional(readOnly = true)
    public Page<CupomResponse> listar(String busca, int pagina, int porPagina) {
        if (pagina < 0 || porPagina < 1 || porPagina > 100 || busca.length() > 100) throw ApiException.dadosInvalidos("Confira a busca e a paginação.");
        String termo = "%" + busca.trim().toLowerCase(java.util.Locale.ROOT).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        return cupons.findAll((raiz, query, cb) -> cb.or(cb.like(cb.lower(raiz.get("codigo")), termo, '\\'),
                cb.like(cb.lower(raiz.get("descricao")), termo, '\\')), PageRequest.of(pagina, porPagina, Sort.by("codigo"))).map(CupomResponse::de);
    }
    @Transactional
    public CupomResponse criar(CupomRequest p) { Cupom c = new Cupom(); p.aplicar(c); return CupomResponse.de(cupons.saveAndFlush(c)); }
    @Transactional
    public CupomResponse atualizar(UUID id, CupomRequest p) { Cupom c = buscar(id); p.aplicar(c); cupons.flush(); return CupomResponse.de(c); }
    @Transactional
    public void excluir(UUID id) { cupons.delete(buscar(id)); }
    private Cupom buscar(UUID id) { return cupons.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CUPOM_NAO_ENCONTRADO", "Cupom não encontrado.")); }
}
