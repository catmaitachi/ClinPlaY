package com.clinplay.api.modules.profiles.models.converters;

import com.clinplay.api.modules.profiles.models.enums.StatusConta;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/** Mantém {@link StatusConta} como o mesmo número (0/1/2) no banco. */
@Converter(autoApply = true)
public class StatusContaConverter implements AttributeConverter<StatusConta, Byte> {

    @Override
    public Byte convertToDatabaseColumn(StatusConta status) {
        return status == null ? null : status.getCodigo();
    }

    @Override
    public StatusConta convertToEntityAttribute(Byte codigo) {
        return codigo == null ? null : StatusConta.porCodigo(codigo);
    }

}
