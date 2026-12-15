
package com.finance.finance_tracker.controller;

import com.finance.finance_tracker.dto.RegisterRequest;
import com.finance.finance_tracker.dto.RegisterResponse;
import com.finance.finance_tracker.dto.LoginRequest;
import com.finance.finance_tracker.dto.LoginResponse;

import com.finance.finance_tracker.model.User;
import com.finance.finance_tracker.repository.UserRepository;
import com.finance.finance_tracker.security.JwtService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = {
    "http://localhost:5173",
    "https://finance-flow-seven-theta.vercel.app"
})
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@RequestBody RegisterRequest request) {

        String name = request.getName() == null ? "" : request.getName().trim();
        String email = request.getEmail() == null
                ? ""
                : request.getEmail().trim().toLowerCase();
        String password = request.getPassword();

        if (name.isEmpty() || email.isEmpty()
                || password == null || password.isBlank()) {

            return ResponseEntity.badRequest()
                    .body("All fields are required");
        }

        if (userRepository.existsByEmail(email)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("Email is already registered");
        }

        String encryptedPassword = passwordEncoder.encode(password);

        User user = new User(name, email, encryptedPassword);

        User savedUser = userRepository.save(user);

        RegisterResponse response = new RegisterResponse(
                savedUser.getId(),
                savedUser.getName(),
                savedUser.getEmail(),
                "Registration successful"
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<?> loginUser(@RequestBody LoginRequest request) {

        String email = request.getEmail() == null
                ? ""
                : request.getEmail().trim().toLowerCase();

        String password = request.getPassword();

        if (email.isEmpty() || password == null || password.isBlank()) {
            return ResponseEntity.badRequest()
                    .body("Email and password are required");
        }

        var userOptional = userRepository.findByEmail(email);

        if (userOptional.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Invalid email or password");
        }

        User user = userOptional.get();

        if (!passwordEncoder.matches(password, user.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Invalid email or password");
        }

        String token = jwtService.generateToken(user.getEmail());

        LoginResponse response = new LoginResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                "Login successful",
                token
        );

        return ResponseEntity.ok(response);
    }
}
