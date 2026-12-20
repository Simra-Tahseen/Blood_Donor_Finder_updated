package com.blooddonorfinder.dto;

import com.blooddonorfinder.entity.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class ApiDtos {
    private ApiDtos() {
    }

    public record DonorDto(String id, String name, Integer age, Integer weight, String gender,
                           String blood, String phone, String email, String state, String district,
                           String mandal, String village, String pincode, String address,
                           String availability, LocalDate lastDonation) {
        public static DonorDto from(Donor d) {
            return new DonorDto(d.getId(), d.getName(), d.getAge(), d.getWeight(), d.getGender(),
                    d.getBloodGroup(), d.getPhone(), d.getEmail(), d.getState(), d.getDistrict(),
                    d.getMandal(), d.getVillage(), d.getPincode(), d.getAddress(),
                    d.getAvailability(), d.getLastDonationDate());
        }

        public static DonorDto publicView(Donor d) {
            return new DonorDto(d.getId(), d.getName(), null, null, null,
                    d.getBloodGroup(), null, null, d.getState(), d.getDistrict(),
                    d.getMandal(), d.getVillage(), null, null,
                    d.getAvailability(), d.getLastDonationDate());
        }
    }

    public record RequestDto(String id, String patient, String blood, Integer units, String hospital,
                             String phone, String state, String district, String mandal, String village,
                             String urgency, LocalDate requiredDate, String details, String status,
                             Instant created) {
        public static RequestDto from(BloodRequest r) {
            return new RequestDto(r.getId(), r.getPatientName(), r.getBloodGroup(), r.getUnits(),
                    r.getHospitalName(), r.getHospitalPhone(), r.getState(), r.getDistrict(),
                    r.getMandal(), r.getVillage(), r.getUrgency(), r.getRequiredDate(),
                    r.getDetails(), r.getStatus(), r.getCreatedAt());
        }
    }

    public record CampDto(String id, String name, String organizer, LocalDate date, String time,
                          String state, String district, String venue, String phone) {
        public static CampDto from(DonationCamp c) {
            return new CampDto(c.getId(), c.getName(), c.getOrganizer(), c.getCampDate(), c.getTime(),
                    c.getState(), c.getDistrict(), c.getVenue(), c.getPhone());
        }
    }

    public record CertificateDto(String id, String donorId, String name, String blood,
                                 LocalDate date, String place) {
        public static CertificateDto from(DonationCertificate c) {
            return new CertificateDto(c.getId(), c.getDonor().getId(),
                    c.getDonorNameSnapshot(), c.getBloodGroupSnapshot(),
                    c.getIssueDate(), c.getPlaceSnapshot());
        }
    }

    public record UserDto(String id, String name, String email, String phone, String role,
                          LocalDate created) {
        public static UserDto from(User u) {
            return new UserDto(u.getId(), u.getName(), u.getEmail(), u.getPhone(),
                    u.getRole(), u.getCreatedDate());
        }
    }

    public record RegisterRequest(@NotBlank String name, @Email @NotBlank String email,
                                  @Pattern(regexp = "[0-9]{10}") String phone,
                                  @NotBlank String password) {
    }

    public record LoginRequest(@Email @NotBlank String email, @NotBlank String password) {
    }

    public record AuthResponse(String token, UserDto user) {
    }

    public record BootstrapDto(List<DonorDto> donors, List<RequestDto> requests, List<CampDto> camps,
                               Map<String, Integer> stock, List<CertificateDto> certificates,
                               List<UserDto> users, UserDto currentUser, long accountCount) {
    }

    public record RoleUpdate(@NotBlank String role) {
    }

    public record StockUpdate(@Min(0) Integer units) {
    }
}
