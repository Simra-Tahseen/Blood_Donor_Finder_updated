package com.blooddonorfinder.repository;

import com.blooddonorfinder.entity.DonationCertificate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DonationCertificateRepository extends JpaRepository<DonationCertificate, String> {
    List<DonationCertificate> findByDonor_Id(String donorId);

    boolean existsByDonation_Id(String donationId);
}
