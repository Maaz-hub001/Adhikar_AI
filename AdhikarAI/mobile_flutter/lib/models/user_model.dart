class UserModel {
  final int? id;
  final String email;
  final String name;
  final String role;
  final String? token;
  final int? organizationId;
  final String? organizationName;

  UserModel({
    this.id,
    required this.email,
    required this.name,
    required this.role,
    this.token,
    this.organizationId,
    this.organizationName,
  });

  bool get isCitizen => role.toUpperCase() == 'CITIZEN';
  bool get isSocietyResident => role.toUpperCase() == 'SOCIETY_RESIDENT';
  bool get isAdmin => role.toUpperCase() == 'NODAL_ADMIN' || role.toUpperCase() == 'NODAL_OFFICER';
  bool get isSocietyManager => role.toUpperCase() == 'SOCIETY_MANAGER';

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      id: json['id'] is int ? json['id'] : int.tryParse(json['id']?.toString() ?? ''),
      email: json['email'] ?? '',
      name: json['name'] ?? 'User',
      role: json['role'] ?? 'CITIZEN',
      token: json['token'],
      organizationId: json['organizationId'] is int
          ? json['organizationId']
          : int.tryParse(json['organizationId']?.toString() ?? ''),
      organizationName: json['organizationName'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      if (id != null) 'id': id,
      'email': email,
      'name': name,
      'role': role,
      if (token != null) 'token': token,
      if (organizationId != null) 'organizationId': organizationId,
      if (organizationName != null) 'organizationName': organizationName,
    };
  }

  UserModel copyWith({
    int? id,
    String? email,
    String? name,
    String? role,
    String? token,
    int? organizationId,
    String? organizationName,
  }) {
    return UserModel(
      id: id ?? this.id,
      email: email ?? this.email,
      name: name ?? this.name,
      role: role ?? this.role,
      token: token ?? this.token,
      organizationId: organizationId ?? this.organizationId,
      organizationName: organizationName ?? this.organizationName,
    );
  }
}
