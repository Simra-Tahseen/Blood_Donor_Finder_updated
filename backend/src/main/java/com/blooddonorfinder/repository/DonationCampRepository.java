package com.blooddonorfinder.repository;

import com.blooddonorfinder.entity.DonationCamp;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DonationCampRepository extends JpaRepository<DonationCamp, String> {
}
