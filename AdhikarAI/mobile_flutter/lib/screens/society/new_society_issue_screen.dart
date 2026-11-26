import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../../core/constants.dart';
import '../../core/theme.dart';
import '../../models/society_issue_model.dart';
import '../../providers/auth_provider.dart';
import '../../providers/society_issue_provider.dart';
import '../../services/api_service.dart';

class NewSocietyIssueScreen extends StatefulWidget {
  const NewSocietyIssueScreen({Key? key}) : super(key: key);

  @override
  State<NewSocietyIssueScreen> createState() => _NewSocietyIssueScreenState();
}

class _NewSocietyIssueScreenState extends State<NewSocietyIssueScreen> {
  final _formKey = GlobalKey<FormState>();
  final ApiService _apiService = ApiService();
  final ImagePicker _picker = ImagePicker();

  final TextEditingController _titleController = TextEditingController();
  final TextEditingController _descController = TextEditingController();
  final TextEditingController _unitController = TextEditingController(text: "Flat 402");
  final TextEditingController _towerController = TextEditingController(text: "Tower B");
  final TextEditingController _floorController = TextEditingController(text: "4th Floor");
  final TextEditingController _commonAreaController = TextEditingController(text: "West Wing Corridor");

  String _selectedCategory = "COMMON_LIGHTING";
  String _priority = "MODERATE";
  File? _selectedImage;

  bool _isAnalyzingAi = false;
  bool _isSubmitting = false;
  String? _emergencyGuidance;
  String? _aiEstimatedSeverity;
  String? _aiExplanation;
  double? _modelConfidence;

  @override
  void dispose() {
    _titleController.dispose();
    _descController.dispose();
    _unitController.dispose();
    _towerController.dispose();
    _floorController.dispose();
    _commonAreaController.dispose();
    super.dispose();
  }

  Future<void> _pickImage(ImageSource source) async {
    try {
      final picked = await _picker.pickImage(source: source, imageQuality: 80);
      if (picked == null) return;

      setState(() {
        _selectedImage = File(picked.path);
        _isAnalyzingAi = true;
        _emergencyGuidance = null;
      });

      // Run Shared AI Detection
      final result = await _apiService.detectSocietyVisualEvidence(
        imageFile: _selectedImage,
        categoryHint: _selectedCategory,
        textHint: "${_titleController.text} ${_descController.text}".trim(),
      );

      if (mounted) {
        setState(() {
          _isAnalyzingAi = false;
          if (result != null) {
            if (result['assignedPriority'] != null) {
              _priority = result['assignedPriority'].toString();
            }
            if (result['category'] != null) {
              _selectedCategory = result['category'].toString();
            }
            if (result['suggestedDescription'] != null && _descController.text.isEmpty) {
              _descController.text = result['suggestedDescription'].toString();
            }
            if (_titleController.text.isEmpty && result['primaryClass'] != null) {
              final className = result['primaryClass'].toString().replaceAll("_", " ");
              _titleController.text = "${className[0].toUpperCase()}${className.substring(1)} reported in ${_towerController.text}";
            }
            if (result['emergencyGuidance'] != null) {
              _emergencyGuidance = result['emergencyGuidance'].toString();
            }
            _aiEstimatedSeverity = result['estimatedSeverity']?.toString();
            _aiExplanation = result['priorityExplanation']?.toString();
            if (result['highestConfidence'] is num) {
              _modelConfidence = (result['highestConfidence'] as num).toDouble();
            }
          }
        });
      }
    } catch (_) {
      if (mounted) setState(() => _isAnalyzingAi = false);
    }
  }

  Future<void> _handleSubmit() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isSubmitting = true);

    final auth = Provider.of<AuthProvider>(context, listen: false);
    final provider = Provider.of<SocietyIssueProvider>(context, listen: false);

    final issue = SocietyIssueModel(
      title: _titleController.text.trim(),
      description: _descController.text.trim(),
      residentEditedDescription: _descController.text.trim(),
      category: _selectedCategory,
      priority: _priority,
      status: "REPORTED",
      apartmentUnit: _unitController.text.trim(),
      wingOrTower: _towerController.text.trim(),
      floor: _floorController.text.trim(),
      commonAreaLocation: _commonAreaController.text.trim(),
      imageUrl: _selectedImage != null
          ? "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800"
          : null,
      modelConfidence: _modelConfidence ?? 0.88,
      estimatedSeverity: _aiEstimatedSeverity,
      priorityExplanation: _aiExplanation,
      organizationId: auth.organizationId ?? 1,
      organizationName: auth.organizationName ?? "Greenwood Heights Residential Society",
    );

    try {
      await provider.submitIssue(issue);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text("✓ Society Ticket Created & Dispatched to Maintenance!"),
            backgroundColor: Color(0xFF16A34A),
          ),
        );
        Navigator.pop(context);
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isSubmitting = false);
        showDialog(
          context: context,
          builder: (ctx) => AlertDialog(
            title: const Text("Submission Error"),
            content: Text("Failed to submit ticket: ${e.toString()}"),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx), child: const Text("OK")),
            ],
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.backgroundLight,
      appBar: AppBar(
        backgroundColor: const Color(0xFF0F172A),
        title: const Text("Report Society Maintenance Issue", style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Photo Evidence Box
              Container(
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      "Defect Photo & AI Inference",
                      style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13, color: Color(0xFF0F172A)),
                    ),
                    const SizedBox(height: 8),
                    if (_selectedImage != null)
                      ClipRRect(
                        borderRadius: BorderRadius.circular(10),
                        child: Stack(
                          alignment: Alignment.center,
                          children: [
                            Image.file(_selectedImage!, height: 180, width: double.infinity, fit: BoxFit.cover),
                            if (_isAnalyzingAi)
                              Container(
                                color: Colors.black45,
                                height: 180,
                                width: double.infinity,
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: const [
                                    CircularProgressIndicator(color: Colors.white),
                                    SizedBox(height: 10),
                                    Text("Analyzing with Shared YOLOv8...", style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                                  ],
                                ),
                              ),
                          ],
                        ),
                      )
                    else
                      Container(
                        height: 120,
                        width: double.infinity,
                        decoration: BoxDecoration(
                          color: const Color(0xFFF8FAFC),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: const Color(0xFFCBD5E1), style: BorderStyle.solid),
                        ),
                        child: Center(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: const [
                              Icon(Icons.add_photo_alternate_outlined, color: Color(0xFF0D9488), size: 36),
                              SizedBox(height: 6),
                              Text("Capture or upload defect photograph", style: TextStyle(fontSize: 12, color: Color(0xFF64748B))),
                            ],
                          ),
                        ),
                      ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton.icon(
                            icon: const Icon(Icons.camera_alt, size: 16),
                            label: const Text("Camera"),
                            onPressed: () => _pickImage(ImageSource.camera),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: OutlinedButton.icon(
                            icon: const Icon(Icons.photo_library, size: 16),
                            label: const Text("Gallery"),
                            onPressed: () => _pickImage(ImageSource.gallery),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              // Emergency guidance banner
              if (_emergencyGuidance != null) ...[
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF2F2),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: const Color(0xFFFCA5A5)),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.warning_amber_rounded, color: Color(0xFFDC2626), size: 22),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          _emergencyGuidance!,
                          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF991B1B)),
                        ),
                      ),
                    ],
                  ),
                ),
              ],

              const SizedBox(height: 14),

              // Category Selector
              DropdownButtonFormField<String>(
                initialValue: _selectedCategory,
                decoration: const InputDecoration(labelText: "Defect Category"),
                items: AppConstants.societyCategories.map<DropdownMenuItem<String>>((c) {
                  return DropdownMenuItem<String>(
                    value: c['id'],
                    child: Row(
                      children: [
                        Icon(c['icon'], size: 16, color: c['color']),
                        const SizedBox(width: 8),
                        Text(c['name'], style: const TextStyle(fontSize: 13)),
                      ],
                    ),
                  );
                }).toList(),
                onChanged: (val) {
                  if (val != null) setState(() => _selectedCategory = val);
                },
              ),

              const SizedBox(height: 12),

              // Title
              TextFormField(
                controller: _titleController,
                decoration: const InputDecoration(
                  labelText: "Ticket Title *",
                  hintText: "e.g. Corridor lighting fixture broken",
                ),
                validator: (val) => val == null || val.trim().isEmpty ? "Please enter a title" : null,
              ),

              const SizedBox(height: 12),

              // Description (editable AI suggestion)
              TextFormField(
                controller: _descController,
                decoration: InputDecoration(
                  labelText: "Description (Editable AI Suggestion) *",
                  hintText: "Explain the issue in detail...",
                  helperText: "Feel free to customize or refine the AI suggestion above.",
                  suffixIcon: _descController.text.isNotEmpty
                      ? const Icon(Icons.auto_awesome, color: Color(0xFF0D9488), size: 18)
                      : null,
                ),
                maxLines: 3,
                validator: (val) => val == null || val.trim().length < 5 ? "Please provide adequate details" : null,
              ),

              const SizedBox(height: 12),

              // Location within Society
              Row(
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _unitController,
                      decoration: const InputDecoration(labelText: "Flat / Unit"),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: TextFormField(
                      controller: _towerController,
                      decoration: const InputDecoration(labelText: "Tower / Wing"),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 12),

              Row(
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _floorController,
                      decoration: const InputDecoration(labelText: "Floor"),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: TextFormField(
                      controller: _commonAreaController,
                      decoration: const InputDecoration(labelText: "Common Area"),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 14),

              // Priority indicator
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text("Assigned Priority:", style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600)),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: _priority == "CRITICAL"
                            ? const Color(0xFFFEE2E2)
                            : _priority == "HIGH"
                                ? const Color(0xFFFFEDD5)
                                : const Color(0xFFE0F2FE),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        "● $_priority",
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: _priority == "CRITICAL"
                              ? const Color(0xFFDC2626)
                              : _priority == "HIGH"
                                  ? const Color(0xFFEA580C)
                                  : const Color(0xFF0284C7),
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 20),

              // Submit Button
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF0D9488),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                onPressed: _isSubmitting ? null : _handleSubmit,
                child: _isSubmitting
                    ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                    : const Text("Submit Society Ticket", style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: Colors.white)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
