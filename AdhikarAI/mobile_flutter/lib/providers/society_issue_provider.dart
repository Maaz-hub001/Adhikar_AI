import 'package:flutter/material.dart';
import '../models/society_issue_model.dart';
import '../services/api_service.dart';

class SocietyIssueProvider with ChangeNotifier {
  final ApiService _apiService = ApiService();

  List<SocietyIssueModel> _issues = [];
  bool _isLoading = false;
  String? _errorMessage;
  String _selectedCategory = "ALL";
  String _searchQuery = "";

  List<SocietyIssueModel> get rawIssues => _issues;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  String get selectedCategory => _selectedCategory;
  String get searchQuery => _searchQuery;

  List<SocietyIssueModel> get issues {
    return _issues.where((issue) {
      final matchCat = _selectedCategory == "ALL" || issue.category == _selectedCategory;
      final matchSearch = _searchQuery.isEmpty ||
          issue.title.toLowerCase().contains(_searchQuery.toLowerCase()) ||
          issue.description.toLowerCase().contains(_searchQuery.toLowerCase()) ||
          (issue.apartmentUnit != null && issue.apartmentUnit!.toLowerCase().contains(_searchQuery.toLowerCase()));
      return matchCat && matchSearch;
    }).toList();
  }

  void setCategory(String category) {
    _selectedCategory = category;
    notifyListeners();
  }

  void setSearchQuery(String query) {
    _searchQuery = query;
    notifyListeners();
  }

  Future<void> loadIssues() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final list = await _apiService.fetchSocietyIssues();
      _issues = list;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      _issues = [];
    } catch (e) {
      _errorMessage = "Failed to load society tickets: ${e.toString()}";
      _issues = [];
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<SocietyIssueModel?> submitIssue(SocietyIssueModel newIssue) async {
    try {
      final created = await _apiService.submitSocietyIssue(newIssue);
      _issues.insert(0, created);
      notifyListeners();
      return created;
    } catch (e) {
      rethrow;
    }
  }

  Future<bool> verifyIssue(dynamic id, String feedback) async {
    try {
      final updated = await _apiService.verifySocietyIssue(id, feedback);
      final index = _issues.indexWhere((i) => i.id.toString() == id.toString());
      if (index >= 0) {
        _issues[index] = updated;
        notifyListeners();
      }
      return true;
    } catch (_) {
      return false;
    }
  }
}
