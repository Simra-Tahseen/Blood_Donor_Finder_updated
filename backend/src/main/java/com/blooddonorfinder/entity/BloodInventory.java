package com.blooddonorfinder.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "blood_inventory",
        uniqueConstraints = @UniqueConstraint(name = "uk_blood_inventory_bank_group",
                columnNames = {"blood_bank_id", "blood_group"}))
@Getter
@Setter
@NoArgsConstructor
public class BloodInventory {
    @Id
    @Column(length = 36)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "blood_bank_id")
    private BloodBank bloodBank;

    @Column(name = "blood_group", nullable = false, length = 3)
    private String bloodGroup;

    @Column(nullable = false)
    private Integer units;

    @Column(name = "last_updated", nullable = false)
    private Instant lastUpdated;

    @PrePersist
    void onCreate() {
        lastUpdated = Instant.now();
    }

    @PreUpdate
    void onUpdate() {
        lastUpdated = Instant.now();
    }
}
