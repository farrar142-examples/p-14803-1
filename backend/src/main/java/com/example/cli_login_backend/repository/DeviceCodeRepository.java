package com.example.cli_login_backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.cli_login_backend.entity.DeviceCode;

public interface DeviceCodeRepository extends JpaRepository<DeviceCode, Long> {

    Optional<DeviceCode> findByDeviceCode(String deviceCode);

    Optional<DeviceCode> findByUserCode(String userCode);
}
