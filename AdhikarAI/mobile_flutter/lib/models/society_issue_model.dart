class SocietyIssueModel {
  final String? residentName;
  final String? residentPhone;
  final int? id;
  final String title;
  final String description;
  final String category;
  final String priority;
  final String status;
  final String? apartmentUnit;
  final String? wingOrTower;
  final String? floor;
  final String? commonAreaLocation;
  final String? imageUrl;
  final double? modelConfidence;
  final String? estimatedSeverity;
  final String? priorityExplanation;
  final String? residentEditedDescription;
  final String? residentSignOffStatus;
  final String? residentFeedback;
  final int? organizationId;
  final String? organizationName;
  final String? createdAt;
  final int? duplicateCount;
  final bool? isEscalatedToCivic;

  SocietyIssueModel({
    this.id,
    required this.title,
    required this.description,
    required this.category,
    this.priority = "MODERATE",
    this.status = "REPORTED",
    this.residentName,
    this.residentPhone,
    this.apartmentUnit,
    this.wingOrTower,
    this.floor,
    this.commonAreaLocation,
    this.imageUrl,
    this.modelConfidence,
    this.estimatedSeverity,
    this.priorityExplanation,
    this.residentEditedDescription,
    this.residentSignOffStatus,
    this.residentFeedback,
    this.organizationId,
    this.organizationName,
    this.createdAt,
    this.duplicateCount,
    this.isEscalatedToCivic,
  });

  factory SocietyIssueModel.fromJson(Map<String, dynamic> json) {
    return SocietyIssueModel(
      id: json['id'] is int ? json['id'] : int.tryParse(json['id']?.toString() ?? ''),
      title: json['title'] ?? '',
      description: json['description'] ?? '',
      category: json['category'] ?? 'GENERAL',
      priority: json['priority'] ?? 'MODERATE',
      status: json['status'] ?? 'REPORTED',
      residentName: json['residentName'],
      residentPhone: json['residentPhone'],
      apartmentUnit: json['apartmentUnit'] ?? json['unitFloor'],
      wingOrTower: json['wingOrTower'] ?? json['buildingTower'],
      floor: json['floor']?.toString(),
      commonAreaLocation: json['commonAreaLocation'],
      imageUrl: json['imageUrl'] ?? json['evidenceImageUrl'],
      modelConfidence: json['modelConfidence'] != null
          ? (json['modelConfidence'] is num ? (json['modelConfidence'] as num).toDouble() : double.tryParse(json['modelConfidence'].toString()))
          : null,
      estimatedSeverity: json['estimatedSeverity'],
      priorityExplanation: json['priorityExplanation'],
      residentEditedDescription: json['residentEditedDescription'] ?? json['aiSuggestedDescription'],
      residentSignOffStatus: json['residentSignOffStatus'],
      residentFeedback: json['residentFeedback'],
      organizationId: json['organizationId'] is int
          ? json['organizationId']
          : int.tryParse(json['organizationId']?.toString() ?? ''),
      organizationName: json['organizationName'],
      createdAt: json['createdAt']?.toString(),
      duplicateCount: json['duplicateCount'] is int ? json['duplicateCount'] : 1,
      isEscalatedToCivic: json['isEscalatedToCivic'] == true,
    );
  }

  Map<String, dynamic> toJson() {
    final bTower = (wingOrTower != null && wingOrTower!.isNotEmpty) ? wingOrTower! : 'Tower A';
    final uFloor = (apartmentUnit != null && apartmentUnit!.isNotEmpty)
        ? (floor != null && floor!.isNotEmpty ? '$apartmentUnit (Floor $floor)' : apartmentUnit!)
        : (floor != null && floor!.isNotEmpty ? 'Floor $floor' : 'Unit 101');
    final rName = (residentName != null && residentName!.isNotEmpty) ? residentName! : 'Resident User';

    return {
      if (id != null) 'id': id,
      'title': title,
      'description': description,
      'category': category,
      'priority': priority,
      'status': status,
      'buildingTower': bTower,
      'unitFloor': uFloor,
      'residentName': rName,
      if (residentPhone != null) 'residentPhone': residentPhone,
      if (apartmentUnit != null) 'apartmentUnit': apartmentUnit,
      if (wingOrTower != null) 'wingOrTower': wingOrTower,
      if (floor != null) 'floor': floor,
      if (commonAreaLocation != null) 'commonAreaLocation': commonAreaLocation,
      if (imageUrl != null) 'imageUrl': imageUrl,
      if (imageUrl != null) 'evidenceImageUrl': imageUrl,
      if (modelConfidence != null) 'modelConfidence': modelConfidence,
      if (estimatedSeverity != null) 'estimatedSeverity': estimatedSeverity,
      if (priorityExplanation != null) 'priorityExplanation': priorityExplanation,
      if (residentEditedDescription != null) 'residentEditedDescription': residentEditedDescription,
      if (residentEditedDescription != null) 'aiSuggestedDescription': residentEditedDescription,
      if (residentSignOffStatus != null) 'residentSignOffStatus': residentSignOffStatus,
      if (residentFeedback != null) 'residentFeedback': residentFeedback,
      if (organizationId != null) 'organizationId': organizationId,
      if (organizationName != null) 'organizationName': organizationName,
      if (duplicateCount != null) 'duplicateCount': duplicateCount,
      if (isEscalatedToCivic != null) 'isEscalatedToCivic': isEscalatedToCivic,
    };
  }
}
