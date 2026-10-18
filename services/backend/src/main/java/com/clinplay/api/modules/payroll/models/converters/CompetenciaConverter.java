package com.clinplay.api.modules.payroll.models.converters;

import java.time.YearMonth;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * Grava a competência como texto {@code AAAA-MM}.
 *
 * <p>Texto, e não uma data no dia primeiro, porque competência NÃO é um dia: guardá-la
 * como data convidaria alguém a comparar com {@code now()} e a errar por fuso na virada do
 * mês. O formato ISO ordena certo como texto, então {@code order by} continua funcionando.
 *
 * <p>Não é {@code autoApply}: aplicá-lo a todo {@code YearMonth} do sistema mudaria em
 * silêncio a coluna da próxima entidade que usasse o tipo.
 */
@Converter
public class CompetenciaConverter implements AttributeConverter<YearMonth, String> {

    @Override
    public String convertToDatabaseColumn(YearMonth competencia) {
        return competencia == null ? null : competencia.toString();
    }

    @Override
    public YearMonth convertToEntityAttribute(String texto) {
        return texto == null ? null : YearMonth.parse(texto);
    }

}
