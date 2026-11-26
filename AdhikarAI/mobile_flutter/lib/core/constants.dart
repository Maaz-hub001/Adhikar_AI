import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:dio/dio.dart';

class AppConstants {
  static const String _envHost = String.fromEnvironment('SERVER_HOST');
  static const String _envBaseUrl = String.fromEnvironment('BACKEND_URL');

  static String customHost = "";

  // Backend and AI Endpoints
  // Priority: 1. User-custom host (saved in preferences)
  //           2. Compile-time --dart-define=SERVER_HOST=...
  //           3. Web/Desktop -> 'localhost'
  //           4. Android -> '10.0.2.2' (default emulator alias to host machine)
  //           5. Default fallback -> 'localhost'
  static String get defaultHost {
    if (customHost.isNotEmpty) return customHost;
    if (_envHost.isNotEmpty) return _envHost;
    if (kIsWeb) return "localhost";
    if (defaultTargetPlatform == TargetPlatform.android) {
      return "10.0.2.2";
    }
    return "localhost";
  }

  static String get apiBaseUrl {
    if (_envBaseUrl.isNotEmpty) return _envBaseUrl;
    return "http://$defaultHost:8085/api";
  }

  static String get aiServiceUrl => "http://$defaultHost:5000/api/v1";

  static Future<void> loadCustomHost() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final saved = prefs.getString("custom_server_host") ?? "";
      // Purge any obsolete hardcoded LAN addresses
      if (saved == "10.67.57.96" || saved == "192.168.1.35" || saved == "10.164.224.96") {
        await prefs.remove("custom_server_host");
        customHost = "";
      } else {
        customHost = saved;
      }
    } catch (_) {}
  }

  static Future<void> setCustomHost(String host) async {
    customHost = host.trim();
    try {
      final prefs = await SharedPreferences.getInstance();
      if (customHost.isEmpty) {
        await prefs.remove("custom_server_host");
      } else {
        await prefs.setString("custom_server_host", customHost);
      }
    } catch (_) {}
  }

  /// Pings the backend ping endpoint with a short timeout to check connectivity
  static Future<bool> pingBackend([String? targetHost]) async {
    final host = targetHost ?? defaultHost;
    final dio = Dio(BaseOptions(
      connectTimeout: const Duration(seconds: 2),
      receiveTimeout: const Duration(seconds: 2),
    ));

    try {
      final res = await dio.get("http://$host:8085/api/auth/ping");
      return res.statusCode == 200;
    } catch (_) {
      return false;
    }
  }

  /// Automatically scans common subnets (Mobile Hotspot, Home Wi-Fi, Windows Hotspot, Android Emulator)
  /// using the public /api/auth/ping health endpoint.
  static Future<String?> autoScanForLaptop() async {
    final List<String> candidateIps = [
      if (customHost.isNotEmpty) customHost,
      "10.0.2.2", // Android Emulator host alias
      "localhost",
      "127.0.0.1",
      // Common Home Wi-Fi & Hotspot IPs
      for (int i = 1; i <= 30; i++) "192.168.1.$i",
      for (int i = 2; i <= 25; i++) "192.168.43.$i",
      for (int i = 2; i <= 15; i++) "192.168.137.$i",
    ];

    final dio = Dio(BaseOptions(
      connectTimeout: const Duration(milliseconds: 600),
      receiveTimeout: const Duration(milliseconds: 600),
    ));

    for (int batchStart = 0; batchStart < candidateIps.length; batchStart += 8) {
      final batch = candidateIps.sublist(
        batchStart,
        (batchStart + 8 > candidateIps.length) ? candidateIps.length : batchStart + 8,
      );

      final futures = batch.map((ip) async {
        try {
          final res = await dio.get("http://$ip:8085/api/auth/ping");
          if (res.statusCode == 200) {
            return ip;
          }
        } catch (_) {}
        return null;
      });

      final results = await Future.wait(futures);
      for (final match in results) {
        if (match != null) {
          await setCustomHost(match);
          return match;
        }
      }
    }
    return null;
  }

  // App Metadata
  static const String appName = "Adhikar AI";
  static const String appTagline = "Community & Civic Issue Management";
  static const String governmentSubtitle = "Citizen & Society Resident Issue Platform";

  // Society Maintenance Categories (Phase 2)
  static const List<Map<String, dynamic>> societyCategories = [
    {"id": "ELECTRICAL", "name": "Electrical Faults", "icon": Icons.bolt, "color": Color(0xFFF59E0B)},
    {"id": "WIRING_HAZARD", "name": "Exposed Wiring Hazard", "icon": Icons.warning_amber_rounded, "color": Color(0xFFEF4444)},
    {"id": "WATER_LEAKAGE", "name": "Water Leakage & Plumbing", "icon": Icons.water_drop, "color": Color(0xFF0284C7)},
    {"id": "ELEVATOR_LIFT", "name": "Lift / Elevator Malfunction", "icon": Icons.elevator, "color": Color(0xFF8B5CF6)},
    {"id": "HOUSEKEEPING", "name": "Cleaning & Housekeeping", "icon": Icons.cleaning_services, "color": Color(0xFF10B981)},
    {"id": "WASTE_MANAGEMENT", "name": "Waste & Garbage", "icon": Icons.delete_outline, "color": Color(0xFF64748B)},
    {"id": "COMMON_LIGHTING", "name": "Common-Area Lighting", "icon": Icons.lightbulb_outline, "color": Color(0xFFEAB308)},
    {"id": "STRUCTURAL_CIVIL", "name": "Structural / Civil", "icon": Icons.apartment, "color": Color(0xFFD97706)},
    {"id": "OTHER", "name": "Other Society Issue", "icon": Icons.build, "color": Color(0xFF475569)},
  ];

  // 9 Thematic Domains
  static const List<Map<String, dynamic>> thematicDomains = [
    {
      "id": "INFRASTRUCTURE",
      "name": "Roads & Urban/Rural Infrastructure",
      "icon": Icons.add_road,
      "color": Color(0xFF4F46E5),
      "bgColor": Color(0xFFE0E7FF),
    },
    {
      "id": "HEALTHCARE",
      "name": "Sanitation & Public Health",
      "icon": Icons.local_hospital,
      "color": Color(0xFFE11D48),
      "bgColor": Color(0xFFFFE4E6),
    },
    {
      "id": "WATER",
      "name": "Water Resources & Management",
      "icon": Icons.water_drop,
      "color": Color(0xFF0284C7),
      "bgColor": Color(0xFFE0F2FE),
    },
    {
      "id": "ENERGY_ENVIRONMENT",
      "name": "Clean Energy & Environmental Safety",
      "icon": Icons.solar_power,
      "color": Color(0xFFD97706),
      "bgColor": Color(0xFFFEF3C7),
    },
    {
      "id": "AGRICULTURE",
      "name": "Agriculture & Rural Livelihoods",
      "icon": Icons.agriculture,
      "color": Color(0xFF16A34A),
      "bgColor": Color(0xFFDCFCE7),
    },
    {
      "id": "EDUCATION",
      "name": "Education & Skill Development",
      "icon": Icons.school,
      "color": Color(0xFF7C3AED),
      "bgColor": Color(0xFFEDE9FE),
    },
    {
      "id": "ACCESSIBILITY",
      "name": "Accessibility & Assistive Tech",
      "icon": Icons.accessibility_new,
      "color": Color(0xFF0D9488),
      "bgColor": Color(0xFFCCFBF1),
    },
    {
      "id": "PUBLIC_ADMIN",
      "name": "Public Admin & Civic Governance",
      "icon": Icons.account_balance,
      "color": Color(0xFFEA580C),
      "bgColor": Color(0xFFFFEDD5),
    },
    {
      "id": "MINING_REHAB",
      "name": "Mining & Environmental Rehab",
      "icon": Icons.terrain,
      "color": Color(0xFF475569),
      "bgColor": Color(0xFFF1F5F9),
    },
  ];

  // 8 Stages of NEP 2020 Innovation Lifecycle
  static const List<Map<String, dynamic>> stagesOfInnovation = [
    {"key": "SUBMITTED", "label": "Submitted", "desc": "Citizen reported via Mobile 1-Tap GPS", "step": 1},
    {"key": "VALIDATED", "label": "AI Validated", "desc": "NLP & 4-Class YOLOv8 verified", "step": 2},
    {"key": "ASSIGNED", "label": "Assigned to HEI", "desc": "Allocated to University FabLab", "step": 3},
    {"key": "RESEARCH", "label": "Lab Research", "desc": "Literature & student scoping", "step": 4},
    {"key": "PROTOTYPE", "label": "CAD Prototype", "desc": "Engineering prototype built", "step": 5},
    {"key": "TESTING", "label": "Compliance Testing", "desc": "Lab safety & quality validation", "step": 6},
    {"key": "PILOT", "label": "Field Pilot", "desc": "Deployed on-ground in local area", "step": 7},
    {"key": "RESOLVED", "label": "Citizen Verified", "desc": "Citizen confirmed resolution", "step": 8},
  ];
}
