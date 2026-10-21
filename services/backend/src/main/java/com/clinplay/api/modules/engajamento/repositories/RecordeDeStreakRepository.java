package com.clinplay.api.modules.engajamento.repositories;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.engajamento.models.RecordeDeStreak;

public interface RecordeDeStreakRepository extends JpaRepository<RecordeDeStreak, UUID> {
}
