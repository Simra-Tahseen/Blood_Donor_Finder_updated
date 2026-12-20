package com.blooddonorfinder.repository;

import com.blooddonorfinder.entity.BloodInventory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BloodInventoryRepository extends JpaRepository<BloodInventory, String> {
    Optional<BloodInventory> findByBloodBankIsNullAndBloodGroup(String bloodGroup);
}
