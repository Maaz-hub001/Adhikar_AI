import 'package:shared_preferences/shared_preferences.dart';
import '../models/user_model.dart';

class SessionManager {
  static const String _keyToken = "adhikar_token";
  static const String _keyEmail = "adhikar_user_email";
  static const String _keyName = "adhikar_user_name";
  static const String _keyRole = "adhikar_user_role";
  static const String _keyOrgId = "adhikar_org_id";
  static const String _keyOrgName = "adhikar_org_name";

  static Future<void> saveUser(UserModel user) async {
    final prefs = await SharedPreferences.getInstance();
    if (user.token != null && user.token!.isNotEmpty) {
      await prefs.setString(_keyToken, user.token!);
    }
    await prefs.setString(_keyEmail, user.email);
    await prefs.setString(_keyName, user.name);
    await prefs.setString(_keyRole, user.role);

    if (user.organizationId != null) {
      await prefs.setInt(_keyOrgId, user.organizationId!);
    } else {
      await prefs.remove(_keyOrgId);
    }

    if (user.organizationName != null && user.organizationName!.isNotEmpty) {
      await prefs.setString(_keyOrgName, user.organizationName!);
    } else {
      await prefs.remove(_keyOrgName);
    }
  }

  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString(_keyToken);
    if (token == null || token.trim().isEmpty) return null;
    return token.trim();
  }

  static Future<UserModel?> getUser() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString(_keyToken);
    final email = prefs.getString(_keyEmail);
    final role = prefs.getString(_keyRole);

    if (token == null || token.isEmpty || email == null || role == null) {
      return null;
    }

    return UserModel(
      email: email,
      name: prefs.getString(_keyName) ?? 'User',
      role: role,
      token: token,
      organizationId: prefs.getInt(_keyOrgId),
      organizationName: prefs.getString(_keyOrgName),
    );
  }

  static Future<bool> hasValidSession() async {
    final token = await getToken();
    return token != null && token.isNotEmpty;
  }

  static Future<void> clearSession() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_keyToken);
    await prefs.remove(_keyEmail);
    await prefs.remove(_keyName);
    await prefs.remove(_keyRole);
    await prefs.remove(_keyOrgId);
    await prefs.remove(_keyOrgName);
  }
}
