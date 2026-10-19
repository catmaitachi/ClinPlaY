package com.clinplay.api.modules.clinics.dtos;

import com.clinplay.api.modules.clinics.models.Convite;
import com.clinplay.api.modules.clinics.models.TipoVinculo;

/**
 * O que quem abriu o link vê ANTES de aceitar. Só o necessário para decidir: nome e
 * cidade da clínica, para que tipo de conta é, e se ainda vale. CNPJ, equipe e quem criou
 * o convite não saem daqui, porque o link circula fora do controle da clínica.
 */
public record ConvitePublicoResponse(String codigo, String clinicaNome, String cidade, String uf,
        String especialidade, TipoVinculo tipo, Convite.Estado estado, boolean tipoCompativel,
        boolean jaVinculado) {
}
