package com.blooddonorfinder.repository;

import com.blooddonorfinder.entity.Donation;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DonationRepository extends JpaRepository<Donation, String> {
}
