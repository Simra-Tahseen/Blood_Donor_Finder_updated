CREATE TABLE users (
    id VARCHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL,
    phone VARCHAR(10) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL,
    created_date DATE NOT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT ck_users_role CHECK (role IN ('Admin', 'User'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE donors (
    id VARCHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    age INT NOT NULL,
    weight INT NOT NULL,
    gender VARCHAR(20) NOT NULL,
    blood_group VARCHAR(3) NOT NULL,
    phone VARCHAR(10) NOT NULL,
    email VARCHAR(254) NULL,
    state VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    mandal VARCHAR(100) NULL,
    village VARCHAR(100) NULL,
    pincode VARCHAR(6) NULL,
    address VARCHAR(255) NOT NULL,
    availability VARCHAR(20) NOT NULL,
    last_donation_date DATE NULL,
    consent_at DATETIME(6) NULL,
    created_by_user_id VARCHAR(36) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    deleted_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_donors_phone UNIQUE (phone),
    CONSTRAINT ck_donors_blood_group CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    CONSTRAINT ck_donors_age CHECK (age BETWEEN 18 AND 65),
    CONSTRAINT ck_donors_weight CHECK (weight BETWEEN 45 AND 250),
    CONSTRAINT ck_donors_availability CHECK (availability IN ('Available', 'Unavailable')),
    CONSTRAINT fk_donors_created_by_user
        FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE blood_requests (
    id VARCHAR(36) NOT NULL,
    patient_name VARCHAR(100) NOT NULL,
    blood_group VARCHAR(3) NOT NULL,
    units INT NOT NULL,
    hospital_name VARCHAR(150) NOT NULL,
    hospital_phone VARCHAR(10) NOT NULL,
    state VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    mandal VARCHAR(100) NULL,
    village VARCHAR(100) NULL,
    urgency VARCHAR(20) NOT NULL,
    required_date DATE NOT NULL,
    details VARCHAR(2000) NULL,
    status VARCHAR(20) NOT NULL,
    created_by_user_id VARCHAR(36) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT ck_blood_requests_blood_group CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    CONSTRAINT ck_blood_requests_units CHECK (units >= 1),
    CONSTRAINT ck_blood_requests_urgency CHECK (urgency IN ('Normal', 'Urgent', 'Emergency')),
    CONSTRAINT ck_blood_requests_status CHECK (status IN ('Open', 'Fulfilled')),
    CONSTRAINT fk_blood_requests_created_by_user
        FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE donation_camps (
    id VARCHAR(36) NOT NULL,
    name VARCHAR(150) NOT NULL,
    organizer VARCHAR(150) NOT NULL,
    camp_date DATE NOT NULL,
    camp_time VARCHAR(5) NULL,
    state VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    venue VARCHAR(255) NOT NULL,
    phone VARCHAR(10) NULL,
    created_by_user_id VARCHAR(36) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_donation_camps_created_by_user
        FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE donations (
    id VARCHAR(36) NOT NULL,
    donor_id VARCHAR(36) NOT NULL,
    donation_date DATE NOT NULL,
    donation_location VARCHAR(255) NOT NULL,
    verified_status BOOLEAN NOT NULL,
    verified_by_user_id VARCHAR(36) NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_donations_donor
        FOREIGN KEY (donor_id) REFERENCES donors(id) ON DELETE RESTRICT,
    CONSTRAINT fk_donations_verified_by_user
        FOREIGN KEY (verified_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE donation_certificates (
    certificate_id VARCHAR(36) NOT NULL,
    donation_id VARCHAR(36) NOT NULL,
    donor_id VARCHAR(36) NOT NULL,
    issue_date DATE NOT NULL,
    verification_status BOOLEAN NOT NULL,
    donor_name_snapshot VARCHAR(100) NOT NULL,
    blood_group_snapshot VARCHAR(3) NOT NULL,
    place_snapshot VARCHAR(255) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (certificate_id),
    CONSTRAINT uk_donation_certificates_donation UNIQUE (donation_id),
    CONSTRAINT ck_donation_certificates_blood_group CHECK (
        blood_group_snapshot IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')
    ),
    CONSTRAINT fk_donation_certificates_donation
        FOREIGN KEY (donation_id) REFERENCES donations(id) ON DELETE RESTRICT,
    CONSTRAINT fk_donation_certificates_donor
        FOREIGN KEY (donor_id) REFERENCES donors(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE blood_banks (
    id VARCHAR(36) NOT NULL,
    name VARCHAR(150) NOT NULL,
    address VARCHAR(255) NOT NULL,
    state VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    phone VARCHAR(10) NULL,
    email VARCHAR(254) NULL,
    active BOOLEAN NOT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_blood_banks_name_location UNIQUE (name, state, district)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE blood_inventory (
    id VARCHAR(36) NOT NULL,
    blood_bank_id VARCHAR(36) NULL,
    blood_group VARCHAR(3) NOT NULL,
    units INT NOT NULL,
    last_updated DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_blood_inventory_bank_group UNIQUE (blood_bank_id, blood_group),
    CONSTRAINT ck_blood_inventory_blood_group CHECK (
        blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')
    ),
    CONSTRAINT ck_blood_inventory_units CHECK (units >= 0),
    CONSTRAINT fk_blood_inventory_blood_bank
        FOREIGN KEY (blood_bank_id) REFERENCES blood_banks(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE notifications (
    id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NULL,
    recipient_phone VARCHAR(10) NULL,
    recipient_email VARCHAR(254) NULL,
    notification_type VARCHAR(50) NOT NULL,
    message VARCHAR(1000) NOT NULL,
    status VARCHAR(20) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    read_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT ck_notifications_status CHECK (status IN ('Pending', 'Sent', 'Failed', 'Read')),
    CONSTRAINT fk_notifications_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE audit_logs (
    id VARCHAR(36) NOT NULL,
    actor_user_id VARCHAR(36) NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id VARCHAR(36) NOT NULL,
    details VARCHAR(4000) NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_audit_logs_actor_user
        FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_donors_blood_location
    ON donors (blood_group, state, district, availability);
CREATE INDEX idx_blood_requests_status_urgency_date
    ON blood_requests (status, urgency, required_date);
CREATE INDEX idx_donation_camps_location_date
    ON donation_camps (state, district, camp_date);
CREATE INDEX idx_donations_donor_date
    ON donations (donor_id, donation_date);
CREATE INDEX idx_donation_certificates_donor_issue
    ON donation_certificates (donor_id, issue_date);
CREATE INDEX idx_notifications_user_status_created
    ON notifications (user_id, status, created_at);
CREATE INDEX idx_audit_logs_actor_created
    ON audit_logs (actor_user_id, created_at);
