import 'dart:io';
import 'package:dio/dio.dart';
import '../core/constants.dart';
import '../models/challenge_model.dart';
import '../models/ai_result_model.dart';
import '../models/user_model.dart';
import '../models/society_issue_model.dart';
import 'session_manager.dart';

class ApiException implements Exception {
  final String message;
  final int? statusCode;
  ApiException(this.message, [this.statusCode]);

  @override
  String toString() => message;
}

class ConnectionException extends ApiException {
  ConnectionException(String message) : super(message, null);
}

class AuthException extends ApiException {
  AuthException(String message, [int? statusCode]) : super(message, statusCode);
}

class ApiService {
  static final ApiService _instance = ApiService._internal();
  factory ApiService() => _instance;

  late final Dio _dio;

  ApiService._internal() {
    _dio = Dio(
      BaseOptions(
        connectTimeout: const Duration(seconds: 8),
        receiveTimeout: const Duration(seconds: 8),
        sendTimeout: const Duration(seconds: 12),
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
      ),
    );

    // Dynamic Auth Interceptor
    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final token = await SessionManager.getToken();
          if (token != null && token.isNotEmpty) {
            options.headers["Authorization"] = "Bearer $token";
          }
          return handler.next(options);
        },
        onError: (DioException e, handler) async {
          if (e.response?.statusCode == 401) {
            // Expired or invalid session
            await SessionManager.clearSession();
          }
          return handler.next(e);
        },
      ),
    );
  }

  // Helper to construct user-friendly error messages from Dio errors
  ApiException _handleDioError(DioException e) {
    if (e.type == DioExceptionType.connectionTimeout ||
        e.type == DioExceptionType.sendTimeout ||
        e.type == DioExceptionType.receiveTimeout) {
      return ConnectionException(
        "Connection timed out. Please check your network and verify the server IP (${AppConstants.defaultHost}:8085).",
      );
    }
    if (e.type == DioExceptionType.connectionError) {
      return ConnectionException(
        "Cannot connect to Adhikar AI server at ${AppConstants.defaultHost}:8085. Ensure the backend is running and reachable.",
      );
    }
    if (e.response != null) {
      final status = e.response!.statusCode;
      final data = e.response!.data;
      String msg = "Server error ($status)";
      if (data is Map && data['message'] != null) {
        msg = data['message'].toString();
      } else if (data is Map && data['error'] != null) {
        msg = data['error'].toString();
      }

      if (status == 401) {
        return AuthException("Authentication session expired or invalid credentials. Please log in again.", 401);
      }
      if (status == 403) {
        return AuthException("Access denied: You do not have permission for this portal.", 403);
      }
      return ApiException(msg, status);
    }
    return ApiException(e.message ?? "Unexpected network error occurred.");
  }

  // =========================================================================
  // 1. AUTHENTICATION
  // =========================================================================

  Future<UserModel> login(String email, String password) async {
    try {
      final res = await _dio.post(
        '${AppConstants.apiBaseUrl}/auth/login',
        data: {
          "email": email.trim(),
          "password": password,
        },
      );

      if (res.statusCode == 200 && res.data != null) {
        final user = UserModel.fromJson(res.data);
        await SessionManager.saveUser(user);
        return user;
      }
      throw ApiException("Invalid response from authentication server");
    } on DioException catch (e) {
      throw _handleDioError(e);
    }
  }

  Future<void> logout() async {
    await SessionManager.clearSession();
  }

  // =========================================================================
  // 2. CIVIC CHALLENGES (CITIZEN WORKFLOW)
  // =========================================================================

  Future<List<ChallengeModel>> fetchChallenges() async {
    try {
      final res = await _dio.get('${AppConstants.apiBaseUrl}/challenges');
      if (res.statusCode == 200 && res.data is List) {
        return (res.data as List).map((c) => ChallengeModel.fromJson(c)).toList();
      }
      return [];
    } on DioException catch (e) {
      throw _handleDioError(e);
    }
  }

  Future<ChallengeModel> submitChallenge(ChallengeModel challenge) async {
    try {
      final res = await _dio.post(
        '${AppConstants.apiBaseUrl}/challenges',
        data: challenge.toJson(),
      );
      if (res.statusCode == 200 || res.statusCode == 201) {
        return ChallengeModel.fromJson(res.data);
      }
      throw ApiException("Failed to submit issue report");
    } on DioException catch (e) {
      throw _handleDioError(e);
    }
  }

  Future<bool> verifyPilot(dynamic id, String feedback) async {
    try {
      final res = await _dio.post(
        '${AppConstants.apiBaseUrl}/challenges/$id/verify-pilot',
        data: {"feedback": feedback},
      );
      return res.statusCode == 200;
    } on DioException catch (e) {
      throw _handleDioError(e);
    }
  }

  Future<bool> updateStatus(dynamic id, String newStatus, {Map<String, dynamic>? extra}) async {
    try {
      final payload = <String, dynamic>{"status": newStatus};
      if (extra != null) {
        payload.addAll(extra);
      }
      final res = await _dio.put('${AppConstants.apiBaseUrl}/challenges/$id/status', data: payload);
      return res.statusCode == 200;
    } on DioException catch (e) {
      throw _handleDioError(e);
    }
  }

  Future<bool> upvoteChallenge(dynamic id) async {
    try {
      final res = await _dio.post('${AppConstants.apiBaseUrl}/challenges/$id/upvote');
      return res.statusCode == 200;
    } on DioException catch (_) {
      return false;
    }
  }

  // =========================================================================
  // 3. SOCIETY RESIDENT ISSUES WORKFLOW
  // =========================================================================

  Future<List<SocietyIssueModel>> fetchSocietyIssues() async {
    try {
      final res = await _dio.get('${AppConstants.apiBaseUrl}/society/issues/my');
      if (res.statusCode == 200 && res.data is List) {
        return (res.data as List).map((s) => SocietyIssueModel.fromJson(s)).toList();
      }
      return [];
    } on DioException catch (e) {
      throw _handleDioError(e);
    }
  }

  Future<SocietyIssueModel> submitSocietyIssue(SocietyIssueModel issue) async {
    try {
      final res = await _dio.post(
        '${AppConstants.apiBaseUrl}/society/issues',
        data: issue.toJson(),
      );
      if (res.statusCode == 200 || res.statusCode == 201) {
        return SocietyIssueModel.fromJson(res.data);
      }
      throw ApiException("Failed to create society ticket");
    } on DioException catch (e) {
      throw _handleDioError(e);
    }
  }

  Future<SocietyIssueModel> verifySocietyIssue(dynamic id, String feedback) async {
    try {
      final res = await _dio.put(
        '${AppConstants.apiBaseUrl}/society/issues/$id/verify',
        data: {"feedback": feedback},
      );
      if (res.statusCode == 200 && res.data != null) {
        return SocietyIssueModel.fromJson(res.data);
      }
      throw ApiException("Failed to verify society ticket");
    } on DioException catch (e) {
      throw _handleDioError(e);
    }
  }

  // =========================================================================
  // 4. SHARED AI MULTI-MODAL INFERENCE (CIVIC & SOCIETY)
  // =========================================================================

  /// Direct or backend-forwarded YOLOv8 Civic Hazard Vision Detection
  Future<VisionDetectionResult?> detectVisualEvidence({
    File? imageFile,
    List<int>? imageBytes,
    String? fileName,
  }) async {
    try {
      final name = fileName ?? (imageFile != null ? imageFile.path.split(RegExp(r'[/\\]')).last : "evidence.jpg");
      final MultipartFile multipart = imageBytes != null
          ? MultipartFile.fromBytes(imageBytes, filename: name)
          : await MultipartFile.fromFile(imageFile!.path, filename: name);

      FormData formData = FormData.fromMap({"file": multipart});

      final res = await _dio.post(
        '${AppConstants.aiServiceUrl}/detect',
        data: formData,
        options: Options(
          receiveTimeout: const Duration(seconds: 15),
          sendTimeout: const Duration(seconds: 15),
        ),
      );
      if (res.statusCode == 200 && res.data != null) {
        return VisionDetectionResult.fromJson(res.data);
      }
    } catch (_) {}
    return null;
  }

  /// Shared AI Society Defect & Hazard Detection with emergency guidance
  Future<Map<String, dynamic>?> detectSocietyVisualEvidence({
    File? imageFile,
    List<int>? imageBytes,
    String? fileName,
    String? categoryHint,
    String? textHint,
  }) async {
    try {
      final name = fileName ?? (imageFile != null ? imageFile.path.split(RegExp(r'[/\\]')).last : "evidence.jpg");
      final MultipartFile multipart = imageBytes != null
          ? MultipartFile.fromBytes(imageBytes, filename: name)
          : await MultipartFile.fromFile(imageFile!.path, filename: name);

      FormData formData = FormData.fromMap({
        "file": multipart,
        if (categoryHint != null) "category": categoryHint,
        if (textHint != null) "text": textHint,
      });

      final res = await _dio.post(
        '${AppConstants.aiServiceUrl}/society/detect',
        data: formData,
        options: Options(
          receiveTimeout: const Duration(seconds: 15),
          sendTimeout: const Duration(seconds: 15),
        ),
      );
      if (res.statusCode == 200 && res.data is Map) {
        return Map<String, dynamic>.from(res.data);
      }
    } catch (_) {}
    return null;
  }
}
