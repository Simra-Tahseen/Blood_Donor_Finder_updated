package com.blooddonorfinder.repository;

import com.blooddonorfinder.entity.Donor;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DonorRepository extends JpaRepository<Donor, String> {
    Optional<Donor> findByPhone(String phone);
}
