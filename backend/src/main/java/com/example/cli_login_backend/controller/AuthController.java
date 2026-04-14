package com.example.cli_login_backend.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.cli_login_backend.entity.DeviceCode;
import com.example.cli_login_backend.entity.User;
import com.example.cli_login_backend.service.AuthService;
import com.example.cli_login_backend.service.JwtService;
import com.example.cli_login_backend.service.KakaoOAuthService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final KakaoOAuthService kakaoOAuthService;
    private final AuthService authService;
    private final JwtService jwtService;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    // --- Device Code Flow (CLI 로그인) ---

    @PostMapping("/device/code")
    public ResponseEntity<?> createDeviceCode() {
        DeviceCode dc = authService.createDeviceCode();
        return ResponseEntity.ok(Map.of(
                "deviceCode", dc.getDeviceCode(),
                "userCode", dc.getUserCode(),
                "verificationUrl", frontendUrl + "/auth/device",
                "expiresIn", 600,
                "interval", 5
        ));
    }

    @PostMapping("/device/verify")
    public ResponseEntity<?> verifyDeviceCode(@RequestBody Map<String, String> body) {
        String userCode = body.get("userCode");
        String kakaoCode = body.get("kakaoCode");

        if (userCode == null || userCode.isBlank() || kakaoCode == null || kakaoCode.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "userCode and kakaoCode are required"));
        }

        try {
            Map<String, Object> tokenResponse = kakaoOAuthService.getAccessToken(kakaoCode);
            String kakaoAccessToken = (String) tokenResponse.get("access_token");
            Map<String, Object> userInfo = kakaoOAuthService.getUserInfo(kakaoAccessToken);

            authService.verifyDeviceCode(userCode, userInfo);
            return ResponseEntity.ok(Map.of("status", "verified"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/device/authorize")
    public ResponseEntity<?> authorizeDeviceCode(@RequestBody Map<String, String> body) {
        String userCode = body.get("userCode");
        String accessToken = body.get("accessToken");

        if (userCode == null || userCode.isBlank() || accessToken == null || accessToken.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "userCode and accessToken are required"));
        }

        try {
            if (!jwtService.validateToken(accessToken)) {
                return ResponseEntity.status(401).body(Map.of("error", "Invalid token"));
            }
            Long userId = jwtService.getUserIdFromToken(accessToken);
            authService.verifyDeviceCodeByUserId(userCode, userId);
            return ResponseEntity.ok(Map.of("status", "verified"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/device/validate")
    public ResponseEntity<?> validateUserCode(@RequestBody Map<String, String> body) {
        String userCode = body.get("userCode");
        if (userCode == null || userCode.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "userCode is required"));
        }

        DeviceCode dc = authService.validateUserCode(userCode);
        if (dc == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid or expired code"));
        }
        return ResponseEntity.ok(Map.of("valid", true));
    }

    @PostMapping("/device/token")
    public ResponseEntity<?> pollDeviceToken(@RequestBody Map<String, String> body) {
        String deviceCode = body.get("deviceCode");
        if (deviceCode == null || deviceCode.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "deviceCode is required"));
        }

        try {
            Map<String, Object> result = authService.pollDeviceCode(deviceCode);
            return ResponseEntity.ok(result);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // --- 웹 로그인 ---

    @PostMapping("/kakao/login")
    public ResponseEntity<?> kakaoLogin(@RequestBody Map<String, String> body) {
        String kakaoCode = body.get("code");
        if (kakaoCode == null || kakaoCode.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "code is required"));
        }

        Map<String, Object> tokenResponse = kakaoOAuthService.getAccessToken(kakaoCode);
        String kakaoAccessToken = (String) tokenResponse.get("access_token");
        Map<String, Object> userInfo = kakaoOAuthService.getUserInfo(kakaoAccessToken);
        User user = authService.findOrCreateUser(userInfo);

        String accessToken = jwtService.generateAccessToken(user.getId());
        String refreshToken = jwtService.generateRefreshToken(user.getId());

        return ResponseEntity.ok(Map.of(
                "accessToken", accessToken,
                "refreshToken", refreshToken,
                "user", Map.of(
                        "id", user.getId(),
                        "nickname", user.getNickname() != null ? user.getNickname() : "",
                        "email", user.getEmail() != null ? user.getEmail() : "",
                        "profileImageUrl", user.getProfileImageUrl() != null ? user.getProfileImageUrl() : ""
                )
        ));
    }

    @PostMapping("/refresh")
    public ResponseEntity<?> refreshToken(@RequestBody Map<String, String> body) {
        String refreshToken = body.get("refreshToken");
        if (refreshToken == null || refreshToken.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "refreshToken is required"));
        }

        try {
            Map<String, Object> result = authService.refreshAccessToken(refreshToken);
            return ResponseEntity.ok(result);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
