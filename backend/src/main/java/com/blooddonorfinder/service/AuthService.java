package com.blooddonorfinder.service;

import com.blooddonorfinder.dto.ApiDtos;
import com.blooddonorfinder.entity.User;
import com.blooddonorfinder.exception.ApiException;
import com.blooddonorfinder.repository.UserRepository;
import com.blooddonorfinder.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.UUID;

@Service
public class AuthService {
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder,
                       JwtService jwtService) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public ApiDtos.AuthResponse register(ApiDtos.RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (users.findByEmail(email).isPresent()) {
            throw new ApiException(409, "An account with this email already exists.");
        }
        if (request.password().length() < 8) {
            throw new ApiException(400, "Use a password of at least 8 characters.");
        }

        User user = new User();
        user.setId("USR" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase());
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPhone(request.phone());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(users.count() == 0 ? "Admin" : "User");
        user.setCreatedDate(LocalDate.now());
        users.save(user);
        return tokenResponse(user);
    }

    @Transactional(readOnly = true)
    public ApiDtos.AuthResponse login(ApiDtos.LoginRequest request) {
        User user = users.findByEmail(request.email().trim().toLowerCase())
                .orElseThrow(() -> new ApiException(401, "Incorrect email or password."));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ApiException(401, "Incorrect email or password.");
        }
        return tokenResponse(user);
    }

    private ApiDtos.AuthResponse tokenResponse(User user) {
        return new ApiDtos.AuthResponse(
                jwtService.generate(user.getId(), user.getRole()),
                ApiDtos.UserDto.from(user));
    }
}
