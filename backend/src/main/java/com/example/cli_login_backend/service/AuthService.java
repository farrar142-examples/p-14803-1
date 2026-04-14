package com.example.cli_login_backend.service;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.cli_login_backend.entity.DeviceCode;
import com.example.cli_login_backend.entity.User;
import com.example.cli_login_backend.repository.DeviceCodeRepository;
import com.example.cli_login_backend.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final DeviceCodeRepository deviceCodeRepository;
    private final JwtService jwtService;

    @Transactional
    public User findOrCreateUser(Map<String, Object> kakaoUserInfo) {
        Long kakaoId = ((Number) kakaoUserInfo.get("id")).longValue();

        return userRepository.findByKakaoId(kakaoId)
                .map(existingUser -> {
                    updateUserFromKakao(existingUser, kakaoUserInfo);
                    return userRepository.save(existingUser);
                })
                .orElseGet(() -> {
                    User newUser = new User();
                    newUser.setKakaoId(kakaoId);
                    updateUserFromKakao(newUser, kakaoUserInfo);
                    return userRepository.save(newUser);
                });
    }

    @SuppressWarnings("unchecked")
    private void updateUserFromKakao(User user, Map<String, Object> kakaoUserInfo) {
        Map<String, Object> kakaoAccount = (Map<String, Object>) kakaoUserInfo.get("kakao_account");
        if (kakaoAccount != null) {
            Map<String, Object> profile = (Map<String, Object>) kakaoAccount.get("profile");
            if (profile != null) {
                user.setNickname((String) profile.get("nickname"));
                user.setProfileImageUrl((String) profile.get("profile_image_url"));
            }
            if (kakaoAccount.containsKey("email")) {
                user.setEmail((String) kakaoAccount.get("email"));
            }
        }
    }

    // --- Device Code Flow ---

    @Transactional
    public DeviceCode createDeviceCode() {
        DeviceCode dc = new DeviceCode();
        dc.setDeviceCode(UUID.randomUUID().toString());
        dc.setUserCode(generateUserCode());
        dc.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        return deviceCodeRepository.save(dc);
    }

    public DeviceCode validateUserCode(String userCode) {
        String normalized = userCode.replace("-", "").toUpperCase();
        String formatted = normalized.substring(0, 4) + "-" + normalized.substring(4);

        return deviceCodeRepository.findByUserCode(formatted)
                .filter(dc -> !dc.isVerified() && dc.getExpiresAt().isAfter(LocalDateTime.now()))
                .orElse(null);
    }

    @Transactional
    public void verifyDeviceCode(String userCode, Map<String, Object> kakaoUserInfo) {
        DeviceCode dc = validateUserCode(userCode);
        if (dc == null) {
            throw new IllegalArgumentException("Invalid or expired user code");
        }
        User user = findOrCreateUser(kakaoUserInfo);
        dc.setUserId(user.getId());
        dc.setVerified(true);
        deviceCodeRepository.save(dc);
    }

    @Transactional
    public void verifyDeviceCodeByUserId(String userCode, Long userId) {
        DeviceCode dc = validateUserCode(userCode);
        if (dc == null) {
            throw new IllegalArgumentException("Invalid or expired user code");
        }
        userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        dc.setUserId(userId);
        dc.setVerified(true);
        deviceCodeRepository.save(dc);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> pollDeviceCode(String deviceCode) {
        DeviceCode dc = deviceCodeRepository.findByDeviceCode(deviceCode)
                .orElseThrow(() -> new IllegalArgumentException("Invalid device code"));

        if (dc.getExpiresAt().isBefore(LocalDateTime.now())) {
            return Map.of("status", "expired");
        }

        if (!dc.isVerified()) {
            return Map.of("status", "pending");
        }

        User user = userRepository.findById(dc.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        String accessToken = jwtService.generateAccessToken(user.getId());
        String refreshToken = jwtService.generateRefreshToken(user.getId());

        return Map.of(
                "status", "complete",
                "accessToken", accessToken,
                "refreshToken", refreshToken,
                "user", Map.of(
                        "id", user.getId(),
                        "nickname", user.getNickname() != null ? user.getNickname() : "",
                        "email", user.getEmail() != null ? user.getEmail() : "",
                        "profileImageUrl", user.getProfileImageUrl() != null ? user.getProfileImageUrl() : ""
                )
        );
    }

    // --- Web Login ---

    public Map<String, Object> refreshAccessToken(String refreshToken) {
        if (!jwtService.validateToken(refreshToken) || !jwtService.isRefreshToken(refreshToken)) {
            throw new IllegalArgumentException("Invalid refresh token");
        }

        Long userId = jwtService.getUserIdFromToken(refreshToken);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        String newAccessToken = jwtService.generateAccessToken(user.getId());

        return Map.of(
                "accessToken", newAccessToken,
                "user", Map.of(
                        "id", user.getId(),
                        "nickname", user.getNickname() != null ? user.getNickname() : "",
                        "email", user.getEmail() != null ? user.getEmail() : "",
                        "profileImageUrl", user.getProfileImageUrl() != null ? user.getProfileImageUrl() : ""
                )
        );
    }

    // --- Helper ---

    private String generateUserCode() {
        String chars = "ABCDEFGHJKLMNPQRSTUVWXYZ";
        String digits = "0123456789";
        ThreadLocalRandom rng = ThreadLocalRandom.current();

        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 4; i++) sb.append(chars.charAt(rng.nextInt(chars.length())));
        sb.append('-');
        for (int i = 0; i < 4; i++) sb.append(digits.charAt(rng.nextInt(digits.length())));
        return sb.toString();
    }
}
