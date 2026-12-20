package com.blooddonorfinder.repository;

import com.blooddonorfinder.entity.AuditLog;
import com.blooddonorfinder.entity.BloodBank;
import com.blooddonorfinder.entity.BloodInventory;
import com.blooddonorfinder.entity.BloodRequest;
import com.blooddonorfinder.entity.Donation;
import com.blooddonorfinder.entity.DonationCamp;
import com.blooddonorfinder.entity.DonationCertificate;
import com.blooddonorfinder.entity.Donor;
import com.blooddonorfinder.entity.Notification;
import com.blooddonorfinder.entity.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DataJpaTest
@ActiveProfiles("test")
class DatabaseCrudTest {
    @Autowired
    private UserRepository users;
    @Autowired
    private DonorRepository donors;
    @Autowired
    private BloodRequestRepository requests;
    @Autowired
    private DonationCampRepository camps;
    @Autowired
    private DonationRepository donations;
    @Autowired
    private DonationCertificateRepository certificates;
    @Autowired
    private BloodBankRepository banks;
    @Autowired
    private BloodInventoryRepository inventory;
    @Autowired
    private NotificationRepository notifications;
    @Autowired
    private AuditLogRepository auditLogs;
    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void createsUpdatesRetrievesAndDeletesEveryDatabaseEntity() {
        User user = user("USRTEST");
        users.saveAndFlush(user);

        Donor donor = donor("BDNTEST", user);
        donors.saveAndFlush(donor);

        BloodRequest request = request("REQTEST", user);
        requests.saveAndFlush(request);

        DonationCamp camp = camp("CMPTEST", user);
        camps.saveAndFlush(camp);

        BloodBank bank = bank("BNKTEST");
        banks.saveAndFlush(bank);

        BloodInventory stock = inventory("INVTEST", null);
        inventory.saveAndFlush(stock);

        Donation donation = donation("DONTEST", donor, user);
        donations.saveAndFlush(donation);

        DonationCertificate certificate = certificate("CERTTEST", donation, donor);
        certificates.saveAndFlush(certificate);

        Notification notification = notification("NOTTEST", user);
        notifications.saveAndFlush(notification);

        AuditLog audit = audit("AUDTEST", user);
        auditLogs.saveAndFlush(audit);

        donor.setName("Updated Donor");
        donors.saveAndFlush(donor);
        request.setStatus("Fulfilled");
        requests.saveAndFlush(request);
        camp.setVenue("Updated Venue");
        camps.saveAndFlush(camp);
        stock.setUnits(4);
        inventory.saveAndFlush(stock);

        assertEquals("Updated Donor", donors.findById(donor.getId()).orElseThrow().getName());
        assertEquals("Fulfilled", requests.findById(request.getId()).orElseThrow().getStatus());
        assertEquals("Updated Venue", camps.findById(camp.getId()).orElseThrow().getVenue());
        assertEquals(4, inventory.findById(stock.getId()).orElseThrow().getUnits());
        assertEquals(certificate.getId(),
                certificates.findById(certificate.getId()).orElseThrow().getId());
        assertEquals(donation.getId(),
                donations.findById(donation.getId()).orElseThrow().getId());
        assertEquals(bank.getId(), banks.findById(bank.getId()).orElseThrow().getId());
        assertEquals(notification.getId(),
                notifications.findById(notification.getId()).orElseThrow().getId());
        assertEquals(audit.getId(), auditLogs.findById(audit.getId()).orElseThrow().getId());

        auditLogs.delete(audit);
        notifications.delete(notification);
        certificates.delete(certificate);
        donations.delete(donation);
        inventory.delete(stock);
        camps.delete(camp);
        requests.delete(request);
        donors.delete(donor);
        banks.delete(bank);
        users.delete(user);
        users.flush();

        assertFalse(users.existsById(user.getId()));
        assertFalse(donors.existsById(donor.getId()));
        assertFalse(requests.existsById(request.getId()));
        assertFalse(camps.existsById(camp.getId()));
        assertFalse(donations.existsById(donation.getId()));
        assertFalse(certificates.existsById(certificate.getId()));
        assertFalse(banks.existsById(bank.getId()));
        assertFalse(inventory.existsById(stock.getId()));
        assertFalse(notifications.existsById(notification.getId()));
        assertFalse(auditLogs.existsById(audit.getId()));
    }

    @Test
    void createsAllTenRequestedTables() {
        List<String> tables = jdbcTemplate.queryForList(
                "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES", String.class)
                .stream().map(String::toLowerCase).toList();

        List.of("users", "donors", "blood_requests", "donation_camps", "donations",
                        "donation_certificates", "blood_banks", "blood_inventory",
                        "notifications", "audit_logs")
                .forEach(table -> assertTrue(tables.contains(table), "Missing table " + table));
    }

    private User user(String id) {
        User user = new User();
        user.setId(id);
        user.setName("Test User");
        user.setEmail("test@example.com");
        user.setPhone("9999999999");
        user.setPasswordHash("$2a$10$test");
        user.setRole("Admin");
        user.setCreatedDate(LocalDate.now());
        return user;
    }

    private Donor donor(String id, User user) {
        Donor donor = new Donor();
        donor.setId(id);
        donor.setName("Test Donor");
        donor.setAge(30);
        donor.setWeight(70);
        donor.setGender("Male");
        donor.setBloodGroup("O+");
        donor.setPhone("8888888888");
        donor.setEmail("donor@example.com");
        donor.setState("Telangana");
        donor.setDistrict("Hyderabad");
        donor.setAddress("Test Address");
        donor.setAvailability("Available");
        donor.setConsentAt(Instant.now());
        donor.setCreatedByUser(user);
        return donor;
    }

    private BloodRequest request(String id, User user) {
        BloodRequest request = new BloodRequest();
        request.setId(id);
        request.setPatientName("Test Patient");
        request.setBloodGroup("O+");
        request.setUnits(2);
        request.setHospitalName("Test Hospital");
        request.setHospitalPhone("7777777777");
        request.setState("Telangana");
        request.setDistrict("Hyderabad");
        request.setUrgency("Urgent");
        request.setRequiredDate(LocalDate.now().plusDays(1));
        request.setStatus("Open");
        request.setCreatedByUser(user);
        return request;
    }

    private DonationCamp camp(String id, User user) {
        DonationCamp camp = new DonationCamp();
        camp.setId(id);
        camp.setName("Test Camp");
        camp.setOrganizer("Test Organizer");
        camp.setCampDate(LocalDate.now().plusDays(5));
        camp.setState("Telangana");
        camp.setDistrict("Hyderabad");
        camp.setVenue("Test Venue");
        camp.setCreatedByUser(user);
        return camp;
    }

    private BloodBank bank(String id) {
        BloodBank bank = new BloodBank();
        bank.setId(id);
        bank.setName("Test Bank");
        bank.setAddress("Test Bank Address");
        bank.setState("Telangana");
        bank.setDistrict("Hyderabad");
        bank.setActive(true);
        return bank;
    }

    private BloodInventory inventory(String id, BloodBank bank) {
        BloodInventory stock = new BloodInventory();
        stock.setId(id);
        stock.setBloodBank(bank);
        stock.setBloodGroup("O+");
        stock.setUnits(2);
        return stock;
    }

    private Donation donation(String id, Donor donor, User user) {
        Donation donation = new Donation();
        donation.setId(id);
        donation.setDonor(donor);
        donation.setDonationDate(LocalDate.now());
        donation.setDonationLocation("Test Blood Bank");
        donation.setVerifiedStatus(true);
        donation.setVerifiedByUser(user);
        return donation;
    }

    private DonationCertificate certificate(String id, Donation donation, Donor donor) {
        DonationCertificate certificate = new DonationCertificate();
        certificate.setId(id);
        certificate.setDonation(donation);
        certificate.setDonor(donor);
        certificate.setIssueDate(LocalDate.now());
        certificate.setVerificationStatus(true);
        certificate.setDonorNameSnapshot(donor.getName());
        certificate.setBloodGroupSnapshot(donor.getBloodGroup());
        certificate.setPlaceSnapshot(donation.getDonationLocation());
        return certificate;
    }

    private Notification notification(String id, User user) {
        Notification notification = new Notification();
        notification.setId(id);
        notification.setUser(user);
        notification.setRecipientEmail("test@example.com");
        notification.setNotificationType("BLOOD_REQUEST");
        notification.setMessage("Test notification");
        notification.setStatus("Pending");
        return notification;
    }

    private AuditLog audit(String id, User user) {
        AuditLog audit = new AuditLog();
        audit.setId(id);
        audit.setActorUser(user);
        audit.setAction("CREATE");
        audit.setEntityType("DONOR");
        audit.setEntityId("BDNTEST");
        audit.setDetails("{\"source\":\"test\"}");
        return audit;
    }
}
