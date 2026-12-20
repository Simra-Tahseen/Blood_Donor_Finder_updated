package com.blooddonorfinder.repository;

import com.blooddonorfinder.entity.BloodRequest;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BloodRequestRepository extends JpaRepository<BloodRequest, String> {
}
