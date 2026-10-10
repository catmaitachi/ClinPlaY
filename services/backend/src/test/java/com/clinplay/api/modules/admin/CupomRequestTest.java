package com.clinplay.api.modules.admin;

import static org.assertj.core.api.Assertions.assertThat;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import com.clinplay.api.modules.coupons.dtos.CupomRequest;
import com.clinplay.api.modules.coupons.models.Cupom;
import jakarta.validation.Validation;

class CupomRequestTest {
    @Test void regrasOpcionaisEValoresInvalidos() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var validator = factory.getValidator();
            assertThat(validator.validate(new CupomRequest("clin10", null, Cupom.Tipo.PERCENTUAL,
                    BigDecimal.TEN, null, null, null, null, true, List.of()))).isEmpty();
            assertThat(validator.validate(new CupomRequest("clin10", null, Cupom.Tipo.PERCENTUAL,
                    new BigDecimal("100.01"), LocalDate.now(), LocalDate.now().minusDays(1), 1, 2, true, List.of())))
                    .extracting(v -> v.getPropertyPath().toString()).contains("percentualValido", "periodoValido", "limitesValidos");
            assertThat(validator.validate(new CupomRequest("inválido", null, Cupom.Tipo.VALOR_FIXO,
                    new BigDecimal("0.001"), null, null, 0, -1, true, List.of("")))).isNotEmpty();
        }
    }
}
