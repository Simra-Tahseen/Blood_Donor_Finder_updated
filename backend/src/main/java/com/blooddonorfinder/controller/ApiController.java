package com.blooddonorfinder.controller;

import com.blooddonorfinder.dto.ApiDtos;
import com.blooddonorfinder.service.ApiService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ApiController {
    private final ApiService service;

    public ApiController(ApiService service) {
        this.service = service;
    }

    @GetMapping("/bootstrap")
    public ApiDtos.BootstrapDto bootstrap() {
        return service.bootstrap();
    }

    @PostMapping("/donors")
    public ApiDtos.DonorDto createDonor(@Valid @RequestBody ApiDtos.DonorDto donor) {
        return service.saveDonor(donor);
    }

    @PutMapping("/donors/{id}")
    public ApiDtos.DonorDto updateDonor(@PathVariable String id,
                                        @Valid @RequestBody ApiDtos.DonorDto donor) {
        if (!id.equals(donor.id())) {
            throw new IllegalArgumentException("Donor ID does not match the URL.");
        }
        return service.saveDonor(donor);
    }

    @PatchMapping("/donors/{id}/availability")
    public ApiDtos.DonorDto availability(@PathVariable String id,
                                          @RequestBody Map<String, String> body) {
        return service.updateAvailability(id, body.get("availability"));
    }

    @PostMapping("/donors/profile/lookup")
    public ApiDtos.DonorDto lookupDonor(@RequestBody Map<String, String> body) {
        return service.lookupDonor(body.get("id"), body.get("phone"));
    }

    @PostMapping("/donors/{id}/contact")
    public Map<String, String> donorContact(@PathVariable String id) {
        return service.donorContact(id);
    }

    @DeleteMapping("/donors/{id}")
    public void deleteDonor(@PathVariable String id) {
        service.deleteDonor(id);
    }

    @PostMapping("/requests")
    public ApiDtos.RequestDto createRequest(@Valid @RequestBody ApiDtos.RequestDto request) {
        return service.saveRequest(request);
    }

    @PutMapping("/requests/{id}/status")
    public ApiDtos.RequestDto status(@PathVariable String id,
                                     @RequestBody Map<String, String> body) {
        return service.updateRequestStatus(id, body.get("status"));
    }

    @DeleteMapping("/requests/{id}")
    public void deleteRequest(@PathVariable String id) {
        service.deleteRequest(id);
    }

    @GetMapping("/camps")
    public List<ApiDtos.CampDto> camps() {
        return service.bootstrap().camps();
    }

    @PostMapping("/camps")
    public ApiDtos.CampDto createCamp(@Valid @RequestBody ApiDtos.CampDto camp) {
        return service.saveCamp(camp);
    }

    @DeleteMapping("/camps/{id}")
    public void deleteCamp(@PathVariable String id) {
        service.deleteCamp(id);
    }

    @GetMapping("/certificates/search")
    public List<ApiDtos.CertificateDto> searchCertificates(@RequestParam String query) {
        return service.findCertificates(query);
    }

    @PostMapping("/certificates")
    public ApiDtos.CertificateDto createCertificate(@Valid @RequestBody ApiDtos.CertificateDto certificate) {
        return service.saveCertificate(certificate);
    }

    @PutMapping("/users/{id}/role")
    public ApiDtos.UserDto role(@PathVariable String id, @Valid @RequestBody ApiDtos.RoleUpdate role) {
        return service.updateRole(id, role.role());
    }

    @DeleteMapping("/users/{id}")
    public void deleteUser(@PathVariable String id) {
        service.deleteUser(id);
    }

    @PutMapping("/stock/{bloodGroup}")
    public Map<String, Integer> stock(@PathVariable String bloodGroup,
                                      @Valid @RequestBody ApiDtos.StockUpdate update) {
        return service.updateStock(bloodGroup, update.units());
    }
}
