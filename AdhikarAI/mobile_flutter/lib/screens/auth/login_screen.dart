import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/constants.dart';
import '../../core/theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/challenge_provider.dart';
import '../../providers/society_issue_provider.dart';
import '../home/home_screen.dart';
import '../society/society_resident_home_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({Key? key}) : super(key: key);

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final TextEditingController _emailController = TextEditingController(text: "citizen@adhikar.in");
  final TextEditingController _passwordController = TextEditingController(text: "Adhikar@2026");
  bool _obscurePassword = true;
  bool _isCheckingHost = false;
  bool _isServerReachable = false;

  @override
  void initState() {
    super.initState();
    _checkServerPing();
  }

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _checkServerPing() async {
    setState(() => _isCheckingHost = true);
    final isUp = await AppConstants.pingBackend();
    if (mounted) {
      setState(() {
        _isServerReachable = isUp;
        _isCheckingHost = false;
      });
    }
  }

  void _fillPersona(String email, String roleName) {
    setState(() {
      _emailController.text = email;
      _passwordController.text = "Adhikar@2026";
    });
  }

  Future<void> _handleLogin() async {
    if (!_formKey.currentState!.validate()) return;

    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final email = _emailController.text.trim();
    final password = _passwordController.text;

    final success = await authProvider.login(email, password);

    if (!mounted) return;

    if (success) {
      final user = authProvider.currentUser;
      if (user == null) return;

      if (user.isCitizen) {
        // Pre-fetch citizen issues
        Provider.of<ChallengeProvider>(context, listen: false).loadChallenges();
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const HomeScreen()),
        );
      } else if (user.isSocietyResident) {
        // Pre-fetch resident issues
        Provider.of<SocietyIssueProvider>(context, listen: false).loadIssues();
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const SocietyResidentHomeScreen()),
        );
      } else {
        // User has an administrative role (Nodal Officer or Society Manager)
        showDialog(
          context: context,
          builder: (ctx) => AlertDialog(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            title: Row(
              children: const [
                Icon(Icons.desktop_windows_outlined, color: Color(0xFF0284C7), size: 26),
                SizedBox(width: 10),
                Expanded(
                  child: Text(
                    "Command Center",
                    style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
                  ),
                ),
              ],
            ),
            content: Text(
              "Signed in as ${user.name} (${user.role}).\n\nAdministrative management consoles, stage advancement, and triage operations are optimized for desktop web browsers.\n\nPlease access Adhikar AI via web to manage administrative workflows.",
              style: const TextStyle(fontSize: 13.5, color: Color(0xFF334155), height: 1.4),
            ),
            actions: [
              TextButton(
                onPressed: () {
                  Navigator.pop(ctx);
                  authProvider.logout();
                },
                child: const Text("Sign Out", style: TextStyle(color: Color(0xFFDC2626))),
              ),
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF0284C7),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                ),
                onPressed: () {
                  Navigator.pop(ctx);
                  // Load citizen view as read-only preview
                  Provider.of<ChallengeProvider>(context, listen: false).loadChallenges();
                  Navigator.of(context).pushReplacement(
                    MaterialPageRoute(builder: (_) => const HomeScreen()),
                  );
                },
                child: const Text("View Citizen Feed", style: TextStyle(color: Colors.white)),
              ),
            ],
          ),
        );
      }
    }
  }

  void _showConnectionSettingsDialog() {
    final hostController = TextEditingController(text: AppConstants.defaultHost);
    bool testing = false;
    String? pingResult;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Padding(
              padding: EdgeInsets.only(
                left: 20,
                right: 20,
                top: 20,
                bottom: MediaQuery.of(context).viewInsets.bottom + 20,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        "Server Connection Settings",
                        style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: Color(0xFF0F172A)),
                      ),
                      IconButton(
                        icon: const Icon(Icons.close),
                        onPressed: () => Navigator.pop(ctx),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    "Configure the Spring Boot backend server IP address or host name.",
                    style: TextStyle(fontSize: 12.5, color: Color(0xFF64748B)),
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: hostController,
                    decoration: InputDecoration(
                      labelText: "Server Host / IP",
                      hintText: "e.g. 10.0.2.2, localhost, or 192.168.1.50",
                      prefixIcon: const Icon(Icons.dns_outlined, color: Color(0xFF0284C7)),
                      suffixIcon: IconButton(
                        icon: const Icon(Icons.radar_outlined, color: Color(0xFF0284C7)),
                        tooltip: "Auto-scan local subnet",
                        onPressed: () async {
                          setModalState(() {
                            testing = true;
                            pingResult = "Scanning subnets for Spring Boot...";
                          });
                          final found = await AppConstants.autoScanForLaptop();
                          setModalState(() {
                            testing = false;
                            if (found != null) {
                              hostController.text = found;
                              pingResult = "✓ Located server at $found:8085";
                            } else {
                              pingResult = "Could not auto-locate. Please type your machine IP manually.";
                            }
                          });
                        },
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 8,
                    children: [
                      ActionChip(
                        label: const Text("10.0.2.2 (Emulator)", style: TextStyle(fontSize: 11)),
                        onPressed: () => hostController.text = "10.0.2.2",
                      ),
                      ActionChip(
                        label: const Text("localhost", style: TextStyle(fontSize: 11)),
                        onPressed: () => hostController.text = "localhost",
                      ),
                    ],
                  ),
                  if (pingResult != null) ...[
                    const SizedBox(height: 10),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: pingResult!.startsWith("✓") ? const Color(0xFFDCFCE7) : const Color(0xFFFEE2E2),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        pingResult!,
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: pingResult!.startsWith("✓") ? const Color(0xFF166534) : const Color(0xFF991B1B),
                        ),
                      ),
                    ),
                  ],
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          onPressed: testing
                              ? null
                              : () async {
                                  setModalState(() {
                                    testing = true;
                                    pingResult = "Pinging http://${hostController.text.trim()}:8085/api/auth/ping...";
                                  });
                                  final ok = await AppConstants.pingBackend(hostController.text.trim());
                                  setModalState(() {
                                    testing = false;
                                    pingResult = ok
                                        ? "✓ Connected successfully to Spring Boot Backend!"
                                        : "✕ Failed to reach http://${hostController.text.trim()}:8085. Check connection.";
                                  });
                                },
                          child: testing
                              ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
                              : const Text("Test Connection"),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: ElevatedButton(
                          style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF0284C7)),
                          onPressed: () async {
                            final host = hostController.text.trim();
                            await AppConstants.setCustomHost(host);
                            Navigator.pop(ctx);
                            _checkServerPing();
                          },
                          child: const Text("Save & Apply", style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final auth = Provider.of<AuthProvider>(context);

    return Scaffold(
      backgroundColor: AppTheme.backgroundLight,
      body: AppPageBackground(
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 420),
                child: Form(
                  key: _formKey,
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // Server status bar
                      Align(
                        alignment: Alignment.topRight,
                        child: GestureDetector(
                          onTap: _showConnectionSettingsDialog,
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                            decoration: BoxDecoration(
                              color: _isServerReachable ? const Color(0xFFDCFCE7) : const Color(0xFFFEE2E2),
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: _isServerReachable ? const Color(0xFF86EFAC) : const Color(0xFFFCA5A5),
                              ),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Container(
                                  width: 8,
                                  height: 8,
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    color: _isCheckingHost
                                        ? const Color(0xFFF59E0B)
                                        : _isServerReachable
                                            ? const Color(0xFF16A34A)
                                            : const Color(0xFFDC2626),
                                  ),
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  _isCheckingHost
                                      ? "Connecting..."
                                      : _isServerReachable
                                          ? "Server Online (${AppConstants.defaultHost})"
                                          : "Server Offline (${AppConstants.defaultHost})",
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w700,
                                    color: _isServerReachable ? const Color(0xFF15803D) : const Color(0xFFB91C1C),
                                  ),
                                ),
                                const SizedBox(width: 4),
                                const Icon(Icons.settings, size: 13, color: Color(0xFF64748B)),
                              ],
                            ),
                          ),
                        ),
                      ),

                      const SizedBox(height: 20),

                      // Logo & Header
                      Center(
                        child: Container(
                          width: 72,
                          height: 72,
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(
                              colors: [Color(0xFF0284C7), Color(0xFF0EA5E9)],
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                            ),
                            borderRadius: BorderRadius.circular(20),
                            boxShadow: [
                              BoxShadow(
                                color: const Color(0xFF0284C7).withValues(alpha: 0.3),
                                blurRadius: 18,
                                offset: const Offset(0, 6),
                              ),
                            ],
                          ),
                          child: const Icon(Icons.auto_awesome, size: 38, color: Colors.white),
                        ),
                      ),
                      const SizedBox(height: 16),

                      const Center(
                        child: Text(
                          "Adhikar AI",
                          style: TextStyle(
                            fontSize: 26,
                            fontWeight: FontWeight.w900,
                            color: Color(0xFF0F172A),
                            letterSpacing: -0.5,
                          ),
                        ),
                      ),
                      const SizedBox(height: 4),
                      const Center(
                        child: Text(
                          "Community & Civic Issue Management",
                          style: TextStyle(
                            fontSize: 13,
                            color: Color(0xFF64748B),
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),

                      const SizedBox(height: 24),

                      // Error message banner
                      if (auth.errorMessage != null) ...[
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFEF2F2),
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: const Color(0xFFFECACA)),
                          ),
                          child: Row(
                            children: [
                              const Icon(Icons.error_outline, color: Color(0xFFDC2626), size: 20),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Text(
                                  auth.errorMessage!,
                                  style: const TextStyle(
                                    fontSize: 12.5,
                                    color: Color(0xFF991B1B),
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 16),
                      ],

                      // Quick persona buttons for testing
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              "Quick Sign-In Personas:",
                              style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF64748B)),
                            ),
                            const SizedBox(height: 8),
                            Row(
                              children: [
                                Expanded(
                                  child: OutlinedButton(
                                    style: OutlinedButton.styleFrom(
                                      padding: const EdgeInsets.symmetric(vertical: 8),
                                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                                    ),
                                    onPressed: () => _fillPersona("citizen@adhikar.in", "Civic Citizen"),
                                    child: const Text("🌾 Civic Citizen", style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: OutlinedButton(
                                    style: OutlinedButton.styleFrom(
                                      padding: const EdgeInsets.symmetric(vertical: 8),
                                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                                    ),
                                    onPressed: () => _fillPersona("resident@greenwood.in", "Society Resident"),
                                    child: const Text("🏠 Resident", style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),

                      const SizedBox(height: 18),

                      // Email input
                      TextFormField(
                        controller: _emailController,
                        keyboardType: TextInputType.emailAddress,
                        decoration: const InputDecoration(
                          labelText: "Email Address",
                          hintText: "e.g. citizen@adhikar.in",
                          prefixIcon: Icon(Icons.email_outlined, color: Color(0xFF0284C7)),
                        ),
                        validator: (val) {
                          if (val == null || val.trim().isEmpty) return "Please enter your email";
                          if (!val.contains("@")) return "Please enter a valid email address";
                          return null;
                        },
                      ),

                      const SizedBox(height: 14),

                      // Password input
                      TextFormField(
                        controller: _passwordController,
                        obscureText: _obscurePassword,
                        decoration: InputDecoration(
                          labelText: "Password",
                          hintText: "Enter password",
                          prefixIcon: const Icon(Icons.lock_outline, color: Color(0xFF0284C7)),
                          suffixIcon: IconButton(
                            icon: Icon(
                              _obscurePassword ? Icons.visibility_off : Icons.visibility,
                              color: const Color(0xFF64748B),
                            ),
                            onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                          ),
                        ),
                        validator: (val) {
                          if (val == null || val.isEmpty) return "Please enter your password";
                          return null;
                        },
                      ),

                      const SizedBox(height: 24),

                      // Login button
                      ElevatedButton(
                        onPressed: auth.isLoading ? null : _handleLogin,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF0284C7),
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          elevation: 3,
                        ),
                        child: auth.isLoading
                            ? const SizedBox(
                                height: 22,
                                width: 22,
                                child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.5),
                              )
                            : Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: const [
                                  Text(
                                    "Sign In",
                                    style: TextStyle(
                                      fontSize: 15,
                                      fontWeight: FontWeight.w800,
                                      color: Colors.white,
                                    ),
                                  ),
                                  SizedBox(width: 8),
                                  Icon(Icons.arrow_forward, size: 18, color: Colors.white),
                                ],
                              ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
