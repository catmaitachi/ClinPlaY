package com.clinplay.api.modules.coupons.repositories;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import com.clinplay.api.modules.coupons.models.Cupom;

public interface CupomRepository extends JpaRepository<Cupom, UUID>, JpaSpecificationExecutor<Cupom> {}
