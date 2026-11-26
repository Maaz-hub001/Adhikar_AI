import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/constants.dart';
import '../../core/theme.dart';
import '../../models/society_issue_model.dart';
import '../../providers/auth_provider.dart';
import '../../providers/society_issue_provider.dart';
import '../auth/login_screen.dart';
import 'new_society_issue_screen.dart';

class SocietyResidentHomeScreen extends StatefulWidget {
  const SocietyResidentHomeScreen({Key? key}) : super(key: key);

  @override
  State<SocietyResidentHomeScreen> createState() => _SocietyResidentHomeScreenState();
}

class _SocietyResidentHomeScreenState extends State<SocietyResidentHomeScreen> {
  final TextEditingController _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      Provider.of<SocietyIssueProvider>(context, listen: false).loadIssues();
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Color _getStatusColor(String status) {
    switch (status.toUpperCase()) {
      case "RESOLVED":
      case "CLOSED":
        return const Color(0xFF16A34A);
      case "WORK_IN_PROGRESS":
      case "DISPATCHED":
        return const Color(0xFF0284C7);
      case "IN_TRIAGE":
        return const Color(0xFFEA580C);
      default:
        return const Color(0xFF64748B);
    }
  }

  Color _getPriorityColor(String priority) {
    switch (priority.toUpperCase()) {
      case "CRITICAL":
        return const Color(0xFFDC2626);
      case "HIGH":
        return const Color(0xFFEA580C);
      case "MODERATE":
        return const Color(0xFF0284C7);
      default:
        return const Color(0xFF16A34A);
    }
  }

  void _showResidentSignOffDialog(SocietyIssueModel issue) {
    final feedbackController = TextEditingController(text: "Verified on site: Issue resolved satisfactorily.");

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: Row(
          children: const [
            Icon(Icons.verified, color: Color(0xFF16A34A), size: 24),
            SizedBox(width: 8),
            Text("Resident Verification", style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              "Please confirm the maintenance repair for ticket #${issue.id}: ${issue.title}.",
              style: const TextStyle(fontSize: 13, color: Color(0xFF475569)),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: feedbackController,
              decoration: const InputDecoration(
                labelText: "Resident Sign-Off Note",
                border: OutlineInputBorder(),
              ),
              maxLines: 2,
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text("Cancel"),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF16A34A)),
            onPressed: () async {
              Navigator.pop(ctx);
              final provider = Provider.of<SocietyIssueProvider>(context, listen: false);
              final ok = await provider.verifyIssue(issue.id, feedbackController.text.trim());
              if (mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text(ok ? "✓ Ticket marked verified & closed!" : "Verification failed. Check network."),
                    backgroundColor: ok ? const Color(0xFF16A34A) : const Color(0xFFDC2626),
                  ),
                );
              }
            },
            child: const Text("✓ Sign Off & Close", style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final auth = Provider.of<AuthProvider>(context);
    final provider = Provider.of<SocietyIssueProvider>(context);
    final user = auth.currentUser;
    final issues = provider.issues;

    final societyName = user?.organizationName ?? "Greenwood Heights Residential Society";

    return Scaffold(
      backgroundColor: AppTheme.backgroundLight,
      appBar: AppBar(
        backgroundColor: const Color(0xFF0F172A),
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                color: const Color(0xFF0D9488),
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Icon(Icons.apartment, color: Colors.white, size: 18),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    societyName,
                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: Colors.white),
                    overflow: TextOverflow.ellipsis,
                  ),
                  Text(
                    "Resident Portal • ${user?.name ?? 'Resident'}",
                    style: const TextStyle(fontSize: 10.5, color: Color(0xFF94A3B8), fontWeight: FontWeight.w600),
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh, color: Colors.white),
            tooltip: "Refresh Tickets",
            onPressed: () => provider.loadIssues(),
          ),
          IconButton(
            icon: const Icon(Icons.logout, color: Color(0xFFFCA5A5)),
            tooltip: "Logout",
            onPressed: () async {
              await auth.logout();
              if (mounted) {
                Navigator.of(context).pushAndRemoveUntil(
                  MaterialPageRoute(builder: (_) => const LoginScreen()),
                  (route) => false,
                );
              }
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () => provider.loadIssues(),
        color: const Color(0xFF0D9488),
        child: ListView(
          padding: const EdgeInsets.only(bottom: 100),
          children: [
            // Welcome Society Banner
            Container(
              margin: const EdgeInsets.all(16),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF0F766E), Color(0xFF115E59)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(16),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.1),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        "RESIDENTIAL FACILITY MANAGEMENT",
                        style: TextStyle(color: Color(0xFF5EEAD4), fontSize: 10.5, fontWeight: FontWeight.w800),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: const Color(0xFF14B8A6).withValues(alpha: 0.3),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: const Color(0xFF2DD4BF), width: 0.8),
                        ),
                        child: Text(
                          "${provider.rawIssues.length} Tickets",
                          style: const TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    societyName,
                    style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: Colors.white),
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    "Fast AI defect triage, auto-assigned maintenance crews, and verified resident sign-off.",
                    style: TextStyle(fontSize: 12, color: Color(0xFFCCFBF1), height: 1.3),
                  ),
                ],
              ),
            ),

            // Search Box
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
              child: TextField(
                controller: _searchController,
                onChanged: (val) => provider.setSearchQuery(val),
                decoration: InputDecoration(
                  hintText: "Search tickets, wing, or flat number...",
                  hintStyle: const TextStyle(fontSize: 13, color: Color(0xFF94A3B8)),
                  prefixIcon: const Icon(Icons.search, color: Color(0xFF64748B), size: 20),
                  suffixIcon: _searchController.text.isNotEmpty
                      ? IconButton(
                          icon: const Icon(Icons.clear, size: 18),
                          onPressed: () {
                            _searchController.clear();
                            provider.setSearchQuery("");
                          },
                        )
                      : null,
                ),
              ),
            ),

            // Category Filter Chips
            SizedBox(
              height: 44,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                children: [
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 4),
                    child: ChoiceChip(
                      label: const Text("All Tickets", style: TextStyle(fontSize: 12)),
                      selected: provider.selectedCategory == "ALL",
                      onSelected: (_) => provider.setCategory("ALL"),
                    ),
                  ),
                  ...AppConstants.societyCategories.map((cat) {
                    final isSel = provider.selectedCategory == cat['id'];
                    return Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: ChoiceChip(
                        avatar: Icon(cat['icon'], size: 14, color: isSel ? Colors.white : cat['color']),
                        label: Text(cat['name'], style: const TextStyle(fontSize: 12)),
                        selected: isSel,
                        onSelected: (_) => provider.setCategory(cat['id']),
                      ),
                    );
                  }).toList(),
                ],
              ),
            ),

            const SizedBox(height: 10),

            // Tickets Section Header
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    "My Maintenance Tickets (${issues.length})",
                    style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: Color(0xFF0F172A)),
                  ),
                  TextButton.icon(
                    style: TextButton.styleFrom(visualDensity: VisualDensity.compact),
                    icon: const Icon(Icons.refresh, size: 14),
                    label: const Text("Reload", style: TextStyle(fontSize: 12)),
                    onPressed: () => provider.loadIssues(),
                  ),
                ],
              ),
            ),

            // Issue Cards List
            if (provider.isLoading)
              const Padding(
                padding: EdgeInsets.all(40),
                child: Center(child: CircularProgressIndicator(color: Color(0xFF0D9488))),
              )
            else if (provider.errorMessage != null && provider.rawIssues.isEmpty)
              Container(
                margin: const EdgeInsets.all(16),
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEF2F2),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFFFECACA)),
                ),
                child: Column(
                  children: [
                    const Icon(Icons.cloud_off_outlined, color: Color(0xFFDC2626), size: 36),
                    const SizedBox(height: 8),
                    Text(
                      provider.errorMessage!,
                      style: const TextStyle(color: Color(0xFF991B1B), fontSize: 13, fontWeight: FontWeight.w600),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 12),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF0D9488)),
                      onPressed: () => provider.loadIssues(),
                      child: const Text("Retry Connection", style: TextStyle(color: Colors.white)),
                    ),
                  ],
                ),
              )
            else if (issues.isEmpty)
              Padding(
                padding: const EdgeInsets.all(40),
                child: Center(
                  child: Column(
                    children: const [
                      Icon(Icons.check_circle_outline, size: 48, color: Color(0xFF94A3B8)),
                      SizedBox(height: 12),
                      Text(
                        "No issues reported in this category",
                        style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Color(0xFF64748B)),
                      ),
                      SizedBox(height: 4),
                      Text(
                        "Tap the button below to report a new maintenance request.",
                        style: TextStyle(fontSize: 12, color: Color(0xFF94A3B8)),
                      ),
                    ],
                  ),
                ),
              )
            else
              ...issues.map((issue) => _buildIssueCard(issue)),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: const Color(0xFF0D9488),
        foregroundColor: Colors.white,
        elevation: 4,
        icon: const Icon(Icons.add_a_photo, size: 20),
        label: const Text(
          "Report Society Issue",
          style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5),
        ),
        onPressed: () {
          Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const NewSocietyIssueScreen()),
          );
        },
      ),
    );
  }

  Widget _buildIssueCard(SocietyIssueModel issue) {
    final statusColor = _getStatusColor(issue.status);
    final priorityColor = _getPriorityColor(issue.priority);

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Top badges
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF1F5F9),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        "#${issue.id ?? 'NEW'}",
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 11, color: Color(0xFF334155)),
                      ),
                    ),
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: priorityColor.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: priorityColor.withValues(alpha: 0.4)),
                      ),
                      child: Text(
                        "● ${issue.priority}",
                        style: TextStyle(color: priorityColor, fontSize: 10.5, fontWeight: FontWeight.w800),
                      ),
                    ),
                  ],
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: statusColor.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: statusColor.withValues(alpha: 0.4)),
                  ),
                  child: Text(
                    issue.status.replaceAll("_", " "),
                    style: TextStyle(color: statusColor, fontSize: 10.5, fontWeight: FontWeight.w800),
                  ),
                ),
              ],
            ),

            const SizedBox(height: 10),

            // Title
            Text(
              issue.title,
              style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w800, color: Color(0xFF0F172A)),
            ),

            const SizedBox(height: 4),

            // Description
            Text(
              issue.residentEditedDescription?.isNotEmpty == true
                  ? issue.residentEditedDescription!
                  : issue.description,
              style: const TextStyle(fontSize: 12.5, color: Color(0xFF475569), height: 1.3),
              maxLines: 3,
              overflow: TextOverflow.ellipsis,
            ),

            const SizedBox(height: 10),

            // Location & Evidence
            Row(
              children: [
                const Icon(Icons.location_on_outlined, size: 14, color: Color(0xFF64748B)),
                const SizedBox(width: 4),
                Expanded(
                  child: Text(
                    issue.apartmentUnit != null
                        ? "Flat ${issue.apartmentUnit} • ${issue.wingOrTower ?? 'Tower'} (Floor ${issue.floor ?? '1'})"
                        : issue.commonAreaLocation ?? "Common Area",
                    style: const TextStyle(fontSize: 11.5, color: Color(0xFF64748B), fontWeight: FontWeight.w600),
                  ),
                ),
                if (issue.duplicateCount != null && issue.duplicateCount! > 1)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      color: const Color(0xFFDCFCE7),
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      "👥 ${issue.duplicateCount} Corroborated",
                      style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFF166534)),
                    ),
                  ),
              ],
            ),

            // Resident Sign-off action if resolved
            if (issue.status == "RESOLVED" && issue.residentSignOffStatus != "VERIFIED") ...[
              const SizedBox(height: 12),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFFBEB),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: const Color(0xFFFDE68A)),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.check_circle_outline, color: Color(0xFFD97706), size: 18),
                    const SizedBox(width: 8),
                    const Expanded(
                      child: Text(
                        "Remediation marked complete. Please verify on site.",
                        style: TextStyle(fontSize: 11.5, color: Color(0xFF92400E), fontWeight: FontWeight.w600),
                      ),
                    ),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF16A34A),
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                        visualDensity: VisualDensity.compact,
                      ),
                      onPressed: () => _showResidentSignOffDialog(issue),
                      child: const Text("Sign Off", style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
