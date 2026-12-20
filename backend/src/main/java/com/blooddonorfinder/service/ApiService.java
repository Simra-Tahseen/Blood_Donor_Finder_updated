package com.blooddonorfinder.service;

import com.blooddonorfinder.dto.ApiDtos;
import com.blooddonorfinder.entity.BloodInventory;
import com.blooddonorfinder.entity.BloodRequest;
import com.blooddonorfinder.entity.Donation;
import com.blooddonorfinder.entity.DonationCamp;
import com.blooddonorfinder.entity.DonationCertificate;
import com.blooddonorfinder.entity.Donor;
import com.blooddonorfinder.entity.User;
import com.blooddonorfinder.exception.ApiException;
import com.blooddonorfinder.repository.BloodInventoryRepository;
import com.blooddonorfinder.repository.BloodRequestRepository;
import com.blooddonorfinder.repository.DonationCampRepository;
import com.blooddonorfinder.repository.DonationCertificateRepository;
import com.blooddonorfinder.repository.DonationRepository;
import com.blooddonorfinder.repository.DonorRepository;
import com.blooddonorfinder.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class ApiService {
    private static final List<String> BLOOD_GROUPS =
            List.of("A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-");

    private final DonorRepository donors;
    private final BloodRequestRepository requests;
    private final DonationCampRepository camps;
    private final DonationCertificateRepository certificates;
    private final DonationRepository donations;
    private final UserRepository users;
    private final BloodInventoryRepository inventory;

    public ApiService(DonorRepository donors, BloodRequestRepository requests,
                      DonationCampRepository camps,
                      DonationCertificateRepository certificates,
                      DonationRepository donations,
                      UserRepository users,
                      BloodInventoryRepository inventory) {
        this.donors = donors;
        this.requests = requests;
        this.camps = camps;
        this.certificates = certificates;
        this.donations = donations;
        this.users = users;
        this.inventory = inventory;
    }

    @Transactional(readOnly = true)
    public ApiDtos.BootstrapDto bootstrap() {
        ApiDtos.UserDto current = currentUser();
        boolean admin = current != null && "Admin".equals(current.role());
        return new ApiDtos.BootstrapDto(
                donors.findAll().stream()
                        .filter(donor -> donor.getDeletedAt() == null)
                        .map(donor -> admin ? ApiDtos.DonorDto.from(donor)
                                : ApiDtos.DonorDto.publicView(donor))
                        .toList(),
                requests.findAll().stream().map(ApiDtos.RequestDto::from).toList(),
                camps.findAll().stream().map(ApiDtos.CampDto::from).toList(),
                stockMap(),
                admin ? certificates.findAll().stream()
                        .map(ApiDtos.CertificateDto::from).toList() : List.of(),
                admin ? users.findAll().stream().map(ApiDtos.UserDto::from).toList() : List.of(),
                current,
                users.count());
    }

    @Transactional
    public ApiDtos.DonorDto saveDonor(ApiDtos.DonorDto dto) {
        String id = blankToNull(dto.id()) != null ? dto.id().trim()
                : "BDN" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase();
        Donor donor = donors.findById(id).orElseGet(Donor::new);
        donor.setId(id);
        donor.setName(dto.name());
        donor.setAge(dto.age());
        donor.setWeight(dto.weight());
        donor.setGender(dto.gender());
        donor.setBloodGroup(dto.blood());
        donor.setPhone(dto.phone());
        donor.setEmail(blankToNull(dto.email()));
        donor.setState(dto.state());
        donor.setDistrict(dto.district());
        donor.setMandal(blankToNull(dto.mandal()));
        donor.setVillage(blankToNull(dto.village()));
        donor.setPincode(blankToNull(dto.pincode()));
        donor.setAddress(dto.address());
        donor.setAvailability(blankToNull(dto.availability()) != null ? dto.availability() : "Available");
        donor.setLastDonationDate(dto.lastDonation());
        if (donor.getConsentAt() == null) donor.setConsentAt(Instant.now());
        if (donor.getCreatedByUser() == null) donor.setCreatedByUser(currentUserEntity());
        donors.findByPhone(dto.phone())
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new ApiException(409, "A donor with this mobile number already exists.");
                });
        try {
            return ApiDtos.DonorDto.from(donors.saveAndFlush(donor));
        } catch (DataIntegrityViolationException ex) {
            throw new ApiException(409, "Could not save donor. Check blood group, age (18-65), weight (45-250), and mobile number.");
        }
    }

    @Transactional
    public void deleteDonor(String id) {
        Donor donor = donors.findById(id)
                .orElseThrow(() -> new ApiException(404, "Donor not found."));
        donor.setDeletedAt(Instant.now());
        donors.save(donor);
    }

    @Transactional
    public ApiDtos.DonorDto updateAvailability(String id, String availability) {
        if (!"Available".equals(availability) && !"Unavailable".equals(availability)) {
            throw new ApiException(400, "Availability must be Available or Unavailable.");
        }
        Donor donor = donors.findById(id)
                .orElseThrow(() -> new ApiException(404, "Donor not found."));
        if (donor.getDeletedAt() != null) {
            throw new ApiException(404, "Donor not found.");
        }
        donor.setAvailability(availability);
        return ApiDtos.DonorDto.from(donors.save(donor));
    }

    @Transactional(readOnly = true)
    public ApiDtos.DonorDto lookupDonor(String id, String phone) {
        Donor donor;
        if (id == null || id.isBlank()) {
            donor = donors.findByPhone(phone)
                    .orElseThrow(() -> new ApiException(404, "Donor not found."));
        } else {
            donor = donors.findById(id)
                    .orElseThrow(() -> new ApiException(404, "Donor not found."));
        }
        if (donor.getDeletedAt() != null || !donor.getPhone().equals(phone)) {
            throw new ApiException(404, "Donor not found.");
        }
        return ApiDtos.DonorDto.from(donor);
    }

    @Transactional(readOnly = true)
    public Map<String, String> donorContact(String id) {
        Donor donor = donors.findById(id)
                .orElseThrow(() -> new ApiException(404, "Donor not found."));
        if (donor.getDeletedAt() != null) {
            throw new ApiException(404, "Donor not found.");
        }
        return Map.of("phone", donor.getPhone());
    }

    @Transactional
    public ApiDtos.RequestDto saveRequest(ApiDtos.RequestDto dto) {
        String id = blankToNull(dto.id()) != null ? dto.id().trim()
                : "REQ" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase();
        BloodRequest request = requests.findById(id).orElseGet(BloodRequest::new);
        request.setId(id);
        request.setPatientName(dto.patient());
        request.setBloodGroup(dto.blood());
        request.setUnits(dto.units());
        request.setHospitalName(dto.hospital());
        request.setHospitalPhone(dto.phone());
        request.setState(dto.state());
        request.setDistrict(dto.district());
        request.setMandal(blankToNull(dto.mandal()));
        request.setVillage(blankToNull(dto.village()));
        request.setUrgency(dto.urgency());
        request.setRequiredDate(dto.requiredDate());
        request.setDetails(blankToNull(dto.details()));
        request.setStatus(blankToNull(dto.status()) != null ? dto.status() : "Open");
        if (request.getCreatedByUser() == null) request.setCreatedByUser(currentUserEntity());
        if (dto.created() != null) request.setCreatedAt(dto.created());
        return ApiDtos.RequestDto.from(requests.saveAndFlush(request));
    }

    @Transactional
    public ApiDtos.RequestDto updateRequestStatus(String id, String status) {
        if (!"Open".equals(status) && !"Fulfilled".equals(status)) {
            throw new ApiException(400, "Status must be Open or Fulfilled.");
        }
        BloodRequest request = requests.findById(id)
                .orElseThrow(() -> new ApiException(404, "Blood request not found."));
        request.setStatus(status);
        return ApiDtos.RequestDto.from(requests.save(request));
    }

    @Transactional
    public void deleteRequest(String id) {
        if (!requests.existsById(id)) {
            throw new ApiException(404, "Blood request not found.");
        }
        requests.deleteById(id);
    }

    @Transactional
    public ApiDtos.CampDto saveCamp(ApiDtos.CampDto dto) {
        String id = blankToNull(dto.id()) != null ? dto.id().trim()
                : "CMP" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase();
        DonationCamp camp = camps.findById(id).orElseGet(DonationCamp::new);
        camp.setId(id);
        camp.setName(dto.name());
        camp.setOrganizer(dto.organizer());
        camp.setCampDate(dto.date());
        camp.setTime(blankToNull(dto.time()));
        camp.setState(dto.state());
        camp.setDistrict(dto.district());
        camp.setVenue(dto.venue());
        camp.setPhone(blankToNull(dto.phone()));
        if (camp.getCreatedByUser() == null) camp.setCreatedByUser(currentUserEntity());
        return ApiDtos.CampDto.from(camps.saveAndFlush(camp));
    }

    @Transactional
    public void deleteCamp(String id) {
        if (!camps.existsById(id)) {
            throw new ApiException(404, "Camp not found.");
        }
        camps.deleteById(id);
    }

    @Transactional
    public ApiDtos.CertificateDto saveCertificate(ApiDtos.CertificateDto dto) {
        String donorId = blankToNull(dto.donorId());
        if (donorId == null) {
            throw new ApiException(400, "Donor ID is required.");
        }
        Donor donor = donors.findById(donorId.toUpperCase())
                .orElseThrow(() -> new ApiException(404, "Donor not found."));
        if (donor.getDeletedAt() != null) {
            throw new ApiException(404, "Donor not found.");
        }
        String certId = blankToNull(dto.id()) != null ? dto.id().trim()
                : "CERT" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();

        Donation donation = new Donation();
        donation.setId("DON" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase());
        donation.setDonor(donor);
        donation.setDonationDate(dto.date());
        donation.setDonationLocation(dto.place());
        donation.setVerifiedStatus(true);
        donation.setVerifiedByUser(currentUserEntity());
        donations.save(donation);

        DonationCertificate certificate = new DonationCertificate();
        certificate.setId(certId);
        certificate.setDonation(donation);
        certificate.setDonor(donor);
        certificate.setIssueDate(dto.date());
        certificate.setVerificationStatus(true);
        certificate.setDonorNameSnapshot(donor.getName());
        certificate.setBloodGroupSnapshot(donor.getBloodGroup());
        certificate.setPlaceSnapshot(dto.place());

        donor.setLastDonationDate(dto.date());
        donors.save(donor);
        incrementGlobalInventory(donor.getBloodGroup());

        try {
            return ApiDtos.CertificateDto.from(certificates.saveAndFlush(certificate));
        } catch (DataIntegrityViolationException ex) {
            throw new ApiException(409, "A certificate with this ID already exists.");
        }
    }

    @Transactional(readOnly = true)
    public List<ApiDtos.CertificateDto> findCertificates(String query) {
        String trimmed = blankToNull(query);
        if (trimmed == null) return List.of();
        String id = trimmed.toUpperCase();
        String phoneMatchDonorId = donors.findByPhone(trimmed).map(Donor::getId).orElse(null);
        return certificates.findAll().stream()
                .filter(certificate -> certificate.getId().equalsIgnoreCase(id)
                        || certificate.getDonor().getId().equalsIgnoreCase(id)
                        || (phoneMatchDonorId != null && phoneMatchDonorId.equals(certificate.getDonor().getId())))
                .map(ApiDtos.CertificateDto::from)
                .toList();
    }

    @Transactional
    public ApiDtos.UserDto updateRole(String id, String role) {
        if (!"Admin".equals(role) && !"User".equals(role)) {
            throw new ApiException(400, "Role must be Admin or User.");
        }
        User user = users.findById(id)
                .orElseThrow(() -> new ApiException(404, "User not found."));
        user.setRole(role);
        return ApiDtos.UserDto.from(users.save(user));
    }

    @Transactional
    public void deleteUser(String id) {
        if (!users.existsById(id)) {
            throw new ApiException(404, "User not found.");
        }
        users.deleteById(id);
    }

    @Transactional
    public Map<String, Integer> updateStock(String bloodGroup, Integer units) {
        if (!BLOOD_GROUPS.contains(bloodGroup)) {
            throw new ApiException(400, "Invalid blood group.");
        }
        BloodInventory item = inventory.findByBloodBankIsNullAndBloodGroup(bloodGroup)
                .orElseGet(BloodInventory::new);
        if (item.getId() == null) {
            item.setId("INV" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase());
        }
        item.setBloodGroup(bloodGroup);
        item.setUnits(units);
        inventory.save(item);
        return stockMap();
    }

    @Transactional(readOnly = true)
    public Map<String, Integer> stockMap() {
        Map<String, Integer> result = new LinkedHashMap<>();
        for (String bloodGroup : BLOOD_GROUPS) {
            result.put(bloodGroup, inventory.findByBloodBankIsNullAndBloodGroup(bloodGroup)
                    .map(BloodInventory::getUnits).orElse(0));
        }
        return result;
    }

    private void incrementGlobalInventory(String bloodGroup) {
        BloodInventory item = inventory.findByBloodBankIsNullAndBloodGroup(bloodGroup)
                .orElseGet(BloodInventory::new);
        if (item.getId() == null) {
            item.setId("INV" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase());
        }
        item.setBloodGroup(bloodGroup);
        item.setUnits((item.getUnits() == null ? 0 : item.getUnits()) + 1);
        inventory.save(item);
    }

    @Transactional(readOnly = true)
    public ApiDtos.UserDto currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            return null;
        }
        return users.findById(auth.getPrincipal().toString())
                .map(ApiDtos.UserDto::from).orElse(null);
    }

    private User currentUserEntity() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            return null;
        }
        return users.findById(auth.getPrincipal().toString()).orElse(null);
    }

    private String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
