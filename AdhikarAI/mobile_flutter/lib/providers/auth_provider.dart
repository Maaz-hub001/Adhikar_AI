import 'package:flutter/material.dart';
import '../models/user_model.dart';
import '../services/api_service.dart';
import '../services/session_manager.dart';

class AuthProvider with ChangeNotifier {
  final ApiService _apiService = ApiService();

  UserModel? _currentUser;
  bool _isLoading = false;
  String? _errorMessage;

  UserModel? get currentUser => _currentUser;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  bool get isAuthenticated => _currentUser != null && (_currentUser!.token?.isNotEmpty ?? false);

  String? get userRole => _currentUser?.role;
  String? get organizationName => _currentUser?.organizationName;
  int? get organizationId => _currentUser?.organizationId;

  // Restore session from local storage on app launch
  Future<bool> checkExistingSession() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final user = await SessionManager.getUser();
      if (user != null && (user.token?.isNotEmpty ?? false)) {
        _currentUser = user;
        _isLoading = false;
        notifyListeners();
        return true;
      }
    } catch (_) {
      await SessionManager.clearSession();
    }

    _currentUser = null;
    _isLoading = false;
    notifyListeners();
    return false;
  }

  // Real backend authentication
  Future<bool> login(String email, String password) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final user = await _apiService.login(email, password);
      _currentUser = user;
      _isLoading = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (e) {
      _errorMessage = "Authentication failed: ${e.toString()}";
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  // Clear session securely
  Future<void> logout() async {
    _isLoading = true;
    notifyListeners();

    try {
      await _apiService.logout();
    } finally {
      _currentUser = null;
      _isLoading = false;
      _errorMessage = null;
      notifyListeners();
    }
  }

  void clearError() {
    _errorMessage = null;
    notifyListeners();
  }
}
