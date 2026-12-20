package com.blooddonorfinder.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "donation_certificates",
        indexes = @Index(name = "idx_donation_certificates_donor_issue",
                columnList = "donor_id,issue_date"))
@Getter
@Setter
@NoArgsConstructor
public class DonationCertificate {
    @Id
    @Column(name = "certificate_id", length = 36)
    private String id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "donation_id", nullable = false, unique = true)
    private Donation donation;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "donor_id", nullable = false)
    private Donor donor;

    @Column(name = "issue_date", nullable = false)
    private LocalDate issueDate;

    @Column(name = "verification_status", nullable = false)
    private boolean verificationStatus;

    @Column(name = "donor_name_snapshot", nullable = false, length = 100)
    private String donorNameSnapshot;

    @Column(name = "blood_group_snapshot", nullable = false, length = 3)
    private String bloodGroupSnapshot;

    @Column(name = "place_snapshot", nullable = false, length = 255)
    private String placeSnapshot;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }
}
