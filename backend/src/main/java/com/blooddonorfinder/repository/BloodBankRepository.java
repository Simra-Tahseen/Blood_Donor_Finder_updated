package com.blooddonorfinder.repository;

import com.blooddonorfinder.entity.BloodBank;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BloodBankRepository extends JpaRepository<BloodBank, String> {
}
