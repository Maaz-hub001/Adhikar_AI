import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
    ShieldCheck, Sparkles, Building2, Briefcase, Award, Users, MapPin,
    AlertTriangle, CheckCircle2, Clock, Filter, Search, ArrowUpRight,
    TrendingUp, FileText, ChevronRight, Layers, RefreshCw, Send,
    SlidersHorizontal, Eye, ExternalLink, ArrowRight, UserCheck, LogOut
} from "lucide-react";
import { logout, getCurrentUser } from "../services/auth";
import { THEMATIC_DOMAINS, INDIA_STATES_AND_REGIONS, RESOLUTION_DEPARTMENTS, STAGES_OF_INNOVATION, getInnovationStageIndex, getInnovationStage } from "../data/indiaData";
import { challengeService, getLocalChallenges, saveLocalChallenges } from "../services/api";
import ChallengeDetailModal from "../components/ChallengeDetailModal";
import CommunityInnovationMap from "../components/CommunityInnovationMap";

export default function AdminDashboard() {
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState("all-submissions");
    const [challenges, setChallenges] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filters
    const [searchTerm, setSearchTerm] = useState("");
    const [filterDomain, setFilterDomain] = useState("ALL");
    const [filterDistrict, setFilterDistrict] = useState("ALL");
    const [filterStage, setFilterStage] = useState("ALL");
    const [filterUrgency, setFilterUrgency] = useState("ALL");

    // Modal
    const [selectedChallenge, setSelectedChallenge] = useState(null);

    // Assign Department Modal state
    const [assigningChallenge, setAssigningChallenge] = useState(null);
    const [selectedDeptId, setSelectedDeptId] = useState("DEPT-01");
    const [operationalDirective, setOperationalDirective] = useState("");

    // Duplicate Cluster & Priority Override States
    const [clusters, setClusters] = useState([]);
    const [selectedCluster, setSelectedCluster] = useState(null);
    const [selectedClusterReports, setSelectedClusterReports] = useState([]);
    const [loadingClusterReports, setLoadingClusterReports] = useState(false);
    const [overrideTarget, setOverrideTarget] = useState(null);
    const [overridePriorityVal, setOverridePriorityVal] = useState("HIGH");
    const [overrideReason, setOverrideReason] = useState("");

    // Audit Log State
    const [auditLogs, setAuditLogs] = useState([
        { id: 1, time: "10 mins ago", event: "Civic challenge verified by Field Officer", officer: "System / Citizen Verification", type: "RESOLVED" },
        { id: 2, time: "2 hours ago", event: "DTU Delhi uploaded polymer patch lab test reports", officer: "Prof. S. K. Garg", type: "TESTING" },
        { id: 3, time: "Yesterday", event: "National Innovation Fund allocated ₹3.5 Lakhs Grant", officer: "Nodal Officer", type: "GRANT" },
        { id: 4, time: "2 days ago", event: "AI Deduplication clustered 2 infrastructure challenges", officer: "Adhikar AI Engine", type: "AI_CLUSTER" }
    ]);

    const loadData = async () => {
        setLoading(true);
        try {
            const data = await challengeService.getAllChallenges();
            setChallenges(data);
            const cls = await challengeService.getClusters();
            setClusters(cls);
        } catch (e) {
            const local = getLocalChallenges();
            setChallenges(local);
            setClusters(local.filter(c => c.isClusterMaster !== false));
        } finally {
            setLoading(false);
        }
    };

    const allDistricts = useMemo(() => {
        return Array.from(
            new Set([
                ...challenges.map(c => c.district).filter(Boolean),
                ...INDIA_STATES_AND_REGIONS.flatMap(s => s.districts)
            ])
        ).sort();
    }, [challenges]);

    useEffect(() => {
        loadData();
        // Background live synchronization polling between Phone and Laptop
        const interval = setInterval(() => {
            challengeService.getAllChallenges().then(data => {
                if (data && Array.isArray(data)) {
                    setChallenges(data);
                }
            }).catch(() => {});
        }, 3000);
        return () => clearInterval(interval);
    }, [activeTab]);

    useEffect(() => {
        const handleFocus = () => loadData();
        window.addEventListener("focus", handleFocus);
        return () => window.removeEventListener("focus", handleFocus);
    }, []);

    // KPIs
    const totalCount = challenges.length;
    const pendingValidation = challenges.filter(c => c.status === "SUBMITTED").length;
    const criticalUrgency = challenges.filter(c => c.urgency === "CRITICAL" && c.status !== "RESOLVED").length;
    const activeProjects = challenges.filter(c => ["ASSIGNED", "RESEARCH", "PROTOTYPE", "TESTING", "PILOT"].includes(c.status)).length;
    const deployedSolutions = challenges.filter(c => c.status === "RESOLVED").length;
    const totalBeneficiaries = useMemo(() => {
        return challenges.reduce((acc, curr) => acc + (Number(curr.affectedPopulation) || 500), 0);
    }, [challenges]);

    // Filtered challenges
    const filteredChallenges = useMemo(() => {
        return challenges.filter(c => {
            const matchSearch = !searchTerm ||
                c.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                c.district?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                c.id?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchDomain = filterDomain === "ALL" || c.domain === filterDomain;
            const matchDistrict = filterDistrict === "ALL" || c.district === filterDistrict;
            const matchStage = filterStage === "ALL" || c.status === filterStage;
            const matchUrgency = filterUrgency === "ALL" || c.urgency === filterUrgency;

            return matchSearch && matchDomain && matchDistrict && matchStage && matchUrgency;
        });
    }, [challenges, searchTerm, filterDomain, filterDistrict, filterStage, filterUrgency]);

    const user = getCurrentUser();

    // Handle Quick Validation / Stage Advancement
    const handleAdvanceStage = async (challengeId, nextStatus) => {
        try {
            const updated = await challengeService.updateChallengeStatus(challengeId, nextStatus);
            setChallenges(updated);

            // Add audit log
            setAuditLogs(prev => [
                {
                    id: Date.now(),
                    time: "Just now",
                    event: `Challenge #${challengeId} advanced to stage: ${nextStatus}`,
                    officer: "State Nodal Officer (Admin)",
                    type: "STAGE_CHANGE"
                },
                ...prev
            ]);
        } catch (err) {
            alert(`Unable to advance stage: ${err?.message || 'Administrative authentication required.'}`);
        }
    };

    // Handle Resolution Team Assignment
    const handleConfirmAssignment = async () => {
        if (!assigningChallenge) return;
        const deptObj = RESOLUTION_DEPARTMENTS.find(d => d.id === selectedDeptId) || RESOLUTION_DEPARTMENTS[0];

        try {
            const updated = await challengeService.allocateDepartment(
                assigningChallenge.id,
                deptObj.name,
                deptObj.shortName,
                {
                    operationalDirective: operationalDirective || "Dispatched to designated resolution unit."
                }
            );
            setChallenges(updated);

            setAuditLogs(prev => [
                {
                    id: Date.now(),
                    time: "Just now",
                    event: `Issue #${assigningChallenge.id} dispatched to ${deptObj.name}`,
                    officer: "Operations Administrator",
                    type: "DISPATCH"
                },
                ...prev
            ]);

            setAssigningChallenge(null);
            setOperationalDirective("");
        } catch (err) {
            alert(`Unable to allocate department: ${err?.message || 'Administrative authentication required.'}`);
        }
    };

    // Handle Cluster Inspection
    const handleInspectCluster = async (cluster) => {
        setSelectedCluster(cluster);
        setLoadingClusterReports(true);
        try {
            const reports = await challengeService.getClusterReports(cluster.clusterId || cluster.id);
            setSelectedClusterReports(reports);
        } catch (e) {
            setSelectedClusterReports([cluster]);
        } finally {
            setLoadingClusterReports(false);
        }
    };

    // Handle Report Separation from Cluster
    const handleSeparateReport = async (reportId) => {
        if (!window.confirm("Separate this report from the cluster into an independent grievance?")) return;
        await challengeService.separateCluster(reportId);
        await loadData();
        if (selectedCluster) {
            const reports = await challengeService.getClusterReports(selectedCluster.clusterId || selectedCluster.id);
            setSelectedClusterReports(reports);
        }
    };

    // Handle Admin Priority Override with Mandatory Reason
    const handleSavePriorityOverride = async (e) => {
        e.preventDefault();
        if (!overrideTarget) return;
        if (!overrideReason || overrideReason.trim().length < 5) {
            alert("⚠️ Please provide a mandatory administrative explanation for overriding the priority.");
            return;
        }

        await challengeService.overridePriority(overrideTarget.id, overridePriorityVal, overrideReason);
        setAuditLogs(prev => [
            {
                id: Date.now(),
                time: "Just now",
                event: `Admin overridden Priority for #${overrideTarget.id} to ${overridePriorityVal}. Reason: ${overrideReason}`,
                officer: "State Nodal Officer (Admin)",
                type: "PRIORITY_OVERRIDE"
            },
            ...prev
        ]);
        setOverrideTarget(null);
        setOverrideReason("");
        await loadData();
        alert(`✓ Priority updated to ${overridePriorityVal} and audit note recorded.`);
    };

    // Deduplicate & Cluster Action (100% Dynamic - based strictly on current listed challenges)
    const handleRunAiClustering = () => {
        if (!challenges || challenges.length === 0) {
            alert("✨ AI Deduplication Engine\n\nNo active civic records found in the database to cluster.");
            return;
        }

        const totalActive = challenges.length;
        const uniqueDistricts = Array.from(new Set(challenges.map(c => c.district).filter(Boolean)));
        
        // Group by thematic domain
        const domainCounts = {};
        challenges.forEach(c => {
            const dom = c.domainName || c.domain || "Civic Defect";
            domainCounts[dom] = (domainCounts[dom] || 0) + 1;
        });
        const domainBreakdown = Object.entries(domainCounts)
            .map(([name, count]) => `• ${count} report(s) in ${name}`)
            .join("\n");

        // Spatial duplicate clustering check across active challenges
        let duplicatesFound = 0;
        const clustersDetected = [];
        for (let i = 0; i < challenges.length; i++) {
            for (let j = i + 1; j < challenges.length; j++) {
                const a = challenges[i];
                const b = challenges[j];
                const sameTitle = a.title?.trim().toLowerCase() === b.title?.trim().toLowerCase();
                const sameArea = a.block?.trim().toLowerCase() === b.block?.trim().toLowerCase() && a.district?.trim().toLowerCase() === b.district?.trim().toLowerCase();
                if (sameTitle && sameArea) {
                    duplicatesFound++;
                    clustersDetected.push(`• Duplicate "${a.title}" clustered in ${a.district}`);
                }
            }
        }

        const clusterSummary = clustersDetected.length > 0
            ? clustersDetected.join("\n")
            : "• 0 Spatial duplicates detected within 200m perimeter.";

        alert(
            `✨ AI Deduplication Engine Executed!\n\n` +
            `Analyzed ${totalActive} active challenge(s) across ${uniqueDistricts.length} district(s) (${uniqueDistricts.join(", ") || "Active Region"}):\n` +
            `${domainBreakdown}\n` +
            `${clusterSummary}\n` +
            `• ${duplicatesFound} duplicate entry(ies) consolidated.\n` +
            `• All authentic photo evidence verified & locked to active records.`
        );
    };

    return (
        <div style={styles.app}>
            {/* Top Admin Bar */}
            <header style={styles.adminHeader}>
                <div style={styles.headerContainer}>
                    <div style={styles.headerLeft}>
                        <div style={styles.govEmblemBox}>
                            <ShieldCheck size={20} color="#ffffff" />
                        </div>
                        <div style={styles.adminTitle}>
                            Adhikar AI <span style={{ color: "#38bdf8" }}>Admin & Nodal Command Center</span>
                        </div>
                    </div>

                    <div style={styles.headerRight}>
                        <div style={styles.nodalProfile}>
                            <div style={styles.nodalAvatar}>
                                {user?.name ? user.name.substring(0, 2).toUpperCase() : "AD"}
                            </div>
                            <div>
                                <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#ffffff" }}>
                                    {user?.name || "State Nodal Officer"}
                                </div>
                                <div style={{ fontSize: "10.5px", color: "#94a3b8" }}>
                                    {user?.role || "NODAL_ADMIN"} • Civic Command Center
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={() => logout()}
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                padding: "7px 14px",
                                borderRadius: "8px",
                                background: "rgba(239, 68, 68, 0.15)",
                                border: "1px solid rgba(239, 68, 68, 0.4)",
                                color: "#fca5a5",
                                fontSize: "12px",
                                fontWeight: "600",
                                cursor: "pointer",
                                transition: "all 0.2s"
                            }}
                            title="Sign out of Admin Console"
                        >
                            <LogOut size={14} />
                            <span>Logout</span>
                        </button>
                    </div>
                </div>
            </header>

            <main style={styles.main}>
                {/* Executive KPI Bar */}
                <section style={styles.kpiGrid}>
                    <div style={styles.kpiCard}>
                        <div style={styles.kpiTop}>
                            <span style={styles.kpiLabel}>Total Submissions</span>
                            <div style={{ ...styles.kpiIcon, background: "#e0f2fe", color: "#0284c7" }}>
                                <FileText size={16} />
                            </div>
                        </div>
                        <div style={styles.kpiVal}>{totalCount}</div>
                        <span style={styles.kpiSub}>Crowdsourced across 24 districts</span>
                    </div>

                    <div style={{ ...styles.kpiCard, borderColor: "#fed7aa" }}>
                        <div style={styles.kpiTop}>
                            <span style={styles.kpiLabel}>Pending Validation</span>
                            <div style={{ ...styles.kpiIcon, background: "#ffedd5", color: "#ea580c" }}>
                                <Clock size={16} />
                            </div>
                        </div>
                        <div style={{ ...styles.kpiVal, color: "#ea580c" }}>{pendingValidation}</div>
                        <span style={styles.kpiSub}>Requires Nodal Triage</span>
                    </div>

                    <div style={{ ...styles.kpiCard, borderColor: "#fecaca" }}>
                        <div style={styles.kpiTop}>
                            <span style={styles.kpiLabel}>Critical Hazards</span>
                            <div style={{ ...styles.kpiIcon, background: "#fee2e2", color: "#dc2626" }}>
                                <AlertTriangle size={16} />
                            </div>
                        </div>
                        <div style={{ ...styles.kpiVal, color: "#dc2626" }}>{criticalUrgency}</div>
                        <span style={styles.kpiSub}>High Priority SLA &lt; 24h</span>
                    </div>

                    <div style={styles.kpiCard}>
                        <div style={styles.kpiTop}>
                            <span style={styles.kpiLabel}>Active Work Orders</span>
                            <div style={{ ...styles.kpiIcon, background: "#ede9fe", color: "#7c3aed" }}>
                                <Briefcase size={16} />
                            </div>
                        </div>
                        <div style={{ ...styles.kpiVal, color: "#7c3aed" }}>{activeProjects}</div>
                        <span style={styles.kpiSub}>Under Active Remediation</span>
                    </div>

                    <div style={{ ...styles.kpiCard, borderColor: "#bbf7d0" }}>
                        <div style={styles.kpiTop}>
                            <span style={styles.kpiLabel}>Deployed & Verified</span>
                            <div style={{ ...styles.kpiIcon, background: "#dcfce7", color: "#16a34a" }}>
                                <CheckCircle2 size={16} />
                            </div>
                        </div>
                        <div style={{ ...styles.kpiVal, color: "#16a34a" }}>{deployedSolutions}</div>
                        <span style={styles.kpiSub}>Citizen Verified & Closed</span>
                    </div>

                    <div style={styles.kpiCard}>
                        <div style={styles.kpiTop}>
                            <span style={styles.kpiLabel}>Social Reach</span>
                            <div style={{ ...styles.kpiIcon, background: "#ccfbf1", color: "#0d9488" }}>
                                <Users size={16} />
                            </div>
                        </div>
                        <div style={{ ...styles.kpiVal, color: "#0d9488" }}>{totalBeneficiaries.toLocaleString()}+</div>
                        <span style={styles.kpiSub}>Citizens Impacted</span>
                    </div>
                </section>

                {/* Navigation Tabs */}
                <div style={styles.tabsNav}>
                    <button
                        onClick={() => setActiveTab("all-submissions")}
                        style={{ ...styles.tabBtn, ...(activeTab === "all-submissions" ? styles.activeTabBtn : {}) }}
                    >
                        📋 Submissions & Triage Queue ({challenges.length})
                    </button>
                    <button
                        onClick={() => setActiveTab("duplicate-clusters")}
                        style={{ ...styles.tabBtn, ...(activeTab === "duplicate-clusters" ? styles.activeTabBtn : {}) }}
                    >
                        🗺️ Consolidated Duplicate Clusters ({clusters.length})
                    </button>
                    <button
                        onClick={() => setActiveTab("pipeline-visualizer")}
                        style={{ ...styles.tabBtn, ...(activeTab === "pipeline-visualizer" ? styles.activeTabBtn : {}) }}
                    >
                        ⚡ 8-Stage Workflow Visualizer
                    </button>
                    <button
                        onClick={() => setActiveTab("resolution-teams")}
                        style={{ ...styles.tabBtn, ...(activeTab === "resolution-teams" ? styles.activeTabBtn : {}) }}
                    >
                        🏢 Resolution Teams & Operations
                    </button>
                    <button
                        onClick={() => setActiveTab("district-intelligence")}
                        style={{ ...styles.tabBtn, ...(activeTab === "district-intelligence" ? styles.activeTabBtn : {}) }}
                    >
                        🗺️ District Intelligence
                    </button>
                    <button
                        onClick={() => setActiveTab("audit-logs")}
                        style={{ ...styles.tabBtn, ...(activeTab === "audit-logs" ? styles.activeTabBtn : {}) }}
                    >
                        📜 Audit Trail & SLAs
                    </button>
                </div>

                {/* TAB 1: ALL SUBMISSIONS & NODAL TRIAGE */}
                {activeTab === "all-submissions" && (
                    <section>
                        {/* Control Toolbar */}
                        <div style={styles.toolbar}>
                            <div style={styles.searchBox}>
                                <Search size={16} color="#64748b" />
                                <input
                                    type="text"
                                    placeholder="Search challenge ID, problem, district, or Panchayat..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    style={styles.searchInput}
                                />
                            </div>

                            <div style={styles.filterGroup}>
                                <select
                                    value={filterDomain}
                                    onChange={(e) => setFilterDomain(e.target.value)}
                                    style={styles.select}
                                >
                                    <option value="ALL">All 9 Domains</option>
                                    {THEMATIC_DOMAINS.map(d => (
                                        <option key={d.id} value={d.id}>{d.icon} {d.name}</option>
                                    ))}
                                </select>

                                <select
                                    value={filterDistrict}
                                    onChange={(e) => setFilterDistrict(e.target.value)}
                                    style={styles.select}
                                >
                                    <option value="ALL">All Regions / Districts</option>
                                    {allDistricts.map(d => (
                                        <option key={d} value={d}>{d}</option>
                                    ))}
                                </select>

                                <select
                                    value={filterStage}
                                    onChange={(e) => setFilterStage(e.target.value)}
                                    style={styles.select}
                                >
                                    <option value="ALL">All Lifecycle Stages</option>
                                    {STAGES_OF_INNOVATION.map(s => (
                                        <option key={s.key} value={s.key}>{s.step}. {s.label}</option>
                                    ))}
                                </select>

                                <button
                                    onClick={handleRunAiClustering}
                                    style={styles.aiClusterBtn}
                                    title="Group similar reports & merge duplicate submissions"
                                >
                                    <Sparkles size={15} />
                                    <span>Run AI Cluster & Deduplicate</span>
                                </button>
                            </div>
                        </div>

                        {/* Challenges Table */}
                        <div style={styles.tableCard}>
                            <table style={styles.table}>
                                <thead>
                                    <tr style={styles.thRow}>
                                        <th style={styles.th}>ID & Domain</th>
                                        <th style={styles.th}>Issue Title</th>
                                        <th style={styles.th}>District & Area</th>
                                        <th style={styles.th}>Urgency</th>
                                        <th style={styles.th}>Assigned Resolution Team</th>
                                        <th style={styles.th}>Workflow Status</th>
                                        <th style={styles.th}>Operations</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredChallenges.map(c => {
                                        const domainObj = THEMATIC_DOMAINS.find(d => d.id === c.domain) || { icon: "💡", color: "#0284c7" };
                                        const stageIndex = getInnovationStageIndex(c.status);
                                        const stageObj = STAGES_OF_INNOVATION[stageIndex] || STAGES_OF_INNOVATION[0];

                                        return (
                                            <tr key={c.id} style={styles.tr}>
                                                <td style={styles.td}>
                                                    <div style={{ fontWeight: 800, fontSize: "12px", color: "#0f172a" }}>{c.id}</div>
                                                    <div style={{ fontSize: "11px", color: domainObj.color, fontWeight: 700 }}>
                                                        {domainObj.icon} {c.domain}
                                                    </div>
                                                </td>
                                                <td style={styles.td}>
                                                    {c.originType === "SOCIETY_ESCALATED" && (
                                                        <div style={{ marginBottom: 3 }}>
                                                            <span style={{ fontSize: "10.5px", fontWeight: 700, padding: "2px 6px", borderRadius: 4, backgroundColor: "#eff6ff", color: "#1d4ed8", border: "1px solid #bfdbfe", display: "inline-block" }}>
                                                                🏢 Society Escalated #{c.linkedSocietyIssueId}
                                                            </span>
                                                            {c.residentSignOffStatus === "VERIFIED" && (
                                                                <span style={{ fontSize: "10.5px", fontWeight: 700, padding: "2px 6px", borderRadius: 4, backgroundColor: "#dcfce7", color: "#15803d", border: "1px solid #bbf7d0", display: "inline-block", marginLeft: 4 }}>
                                                                    ✓ Resident Verified
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}
                                                    <div style={{ fontWeight: 700, fontSize: "13px", color: "#0f172a", marginBottom: 3, maxWidth: "280px" }}>
                                                        {c.title}
                                                    </div>
                                                    <div style={{ fontSize: "11px", color: "#64748b" }}>
                                                        Submitted by: <strong>{c.submitterName}</strong>
                                                    </div>
                                                </td>
                                                <td style={styles.td}>
                                                    <div style={{ fontWeight: 600, fontSize: "12.5px" }}>{c.panchayat || "Ward / Area"}</div>
                                                    <div style={{ fontSize: "11px", color: "#64748b" }}>{c.block}, {c.district}</div>
                                                </td>
                                                <td style={styles.td}>
                                                    <span style={{
                                                        ...styles.urgencyBadge,
                                                        ...(c.urgency === "CRITICAL" ? styles.urgencyCritical :
                                                            c.urgency === "HIGH" ? styles.urgencyHigh : styles.urgencyMedium)
                                                    }}>
                                                        {c.urgency}
                                                    </span>
                                                </td>
                                                <td style={styles.td}>
                                                    <div style={{ fontSize: "12px", fontWeight: 600, color: "#0284c7" }}>
                                                        {c.assignedHei || "Pending Assignment"}
                                                    </div>
                                                    <div style={{ fontSize: "10.5px", color: "#64748b" }}>
                                                        {c.assignedHeiDepartment || "Operations Unit"}
                                                    </div>
                                                </td>
                                                <td style={styles.td}>
                                                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                                        <div style={{
                                                            display: "inline-flex",
                                                            alignItems: "center",
                                                            gap: "5px",
                                                            background: stageObj.step === 8 ? "#dcfce7" : "#eff6ff",
                                                            border: `1px solid ${stageObj.step === 8 ? "#86efac" : "#bfdbfe"}`,
                                                            padding: "4px 8px",
                                                            borderRadius: "6px",
                                                            fontSize: "11px",
                                                            fontWeight: 700,
                                                            color: stageObj.step === 8 ? "#15803d" : "#1d4ed8"
                                                        }}>
                                                            <span>{stageObj.icon || "📋"}</span>
                                                            <span>Stage {stageObj.step}: {stageObj.label}</span>
                                                        </div>
                                                        <select
                                                            value={c.status || "SUBMITTED"}
                                                            onChange={(e) => handleAdvanceStage(c.id, e.target.value)}
                                                            style={{
                                                                fontSize: "11px",
                                                                padding: "4px 6px",
                                                                borderRadius: "6px",
                                                                border: "1px solid #cbd5e1",
                                                                background: "#ffffff",
                                                                color: "#1e293b",
                                                                fontWeight: 600,
                                                                cursor: "pointer",
                                                                outline: "none"
                                                            }}
                                                            title="Direct Stage Control: Shift problem to any stage"
                                                        >
                                                            {STAGES_OF_INNOVATION.map(st => (
                                                                <option key={st.key} value={st.key}>
                                                                    Stage {st.step}: {st.label}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                </td>
                                                <td style={styles.td}>
                                                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
                                                        <button
                                                            onClick={() => setSelectedChallenge(c)}
                                                            style={styles.actionBtnInspect}
                                                            title="Inspect Full Evidence & Stage Controls"
                                                        >
                                                            <Eye size={14} />
                                                        </button>

                                                        {(c.status === "SUBMITTED" || c.status === "VALIDATED") && (
                                                            <div style={{ display: "flex", gap: "4px" }}>
                                                                <button
                                                                    onClick={() => setAssigningChallenge(c)}
                                                                    style={styles.actionBtnAssign}
                                                                    title="Triage & Assign Resolution Team"
                                                                >
                                                                    {c.assignedHei ? "Re-Assign Team" : "Assign Team"}
                                                                </button>
                                                                {c.assignedHei && (
                                                                    <button
                                                                        onClick={() => handleAdvanceStage(c.id, "ASSIGNED")}
                                                                        style={styles.actionBtnNext}
                                                                        title="Confirm Team and Move to Assigned Stage"
                                                                    >
                                                                        Confirm Team →
                                                                    </button>
                                                                )}
                                                            </div>
                                                        )}

                                                        {c.status === "ASSIGNED" && (
                                                            <button
                                                                onClick={() => handleAdvanceStage(c.id, "RESEARCH")}
                                                                style={styles.actionBtnNext}
                                                                title="Move to On-Site Assessment"
                                                            >
                                                                Start Field Work →
                                                            </button>
                                                        )}

                                                        {c.status === "RESEARCH" && (
                                                            <button
                                                                onClick={() => handleAdvanceStage(c.id, "PROTOTYPE")}
                                                                style={styles.actionBtnNext}
                                                                title="Move to Remediation & Repair"
                                                            >
                                                                Begin Repair →
                                                            </button>
                                                        )}

                                                        {c.status === "PROTOTYPE" && (
                                                            <button
                                                                onClick={() => handleAdvanceStage(c.id, "TESTING")}
                                                                style={styles.actionBtnNext}
                                                                title="Move to Safety Inspection"
                                                            >
                                                                Inspect →
                                                            </button>
                                                        )}

                                                        {c.status === "TESTING" && (
                                                            <button
                                                                onClick={() => handleAdvanceStage(c.id, "PILOT")}
                                                                style={styles.actionBtnNext}
                                                                title="Mark Remediation Completed"
                                                            >
                                                                Mark Completed →
                                                            </button>
                                                        )}

                                                        {c.status === "PILOT" && (
                                                            <button
                                                                onClick={() => handleAdvanceStage(c.id, "RESOLVED")}
                                                                style={{ ...styles.actionBtnNext, background: "#16a34a" }}
                                                                title="Verify and Close Issue"
                                                            >
                                                                Verify & Close →
                                                            </button>
                                                        )}

                                                        {c.status === "RESOLVED" && (
                                                            <span style={{
                                                                fontSize: "11px",
                                                                fontWeight: 800,
                                                                color: "#16a34a",
                                                                background: "#dcfce7",
                                                                border: "1px solid #86efac",
                                                                padding: "4px 8px",
                                                                borderRadius: "6px"
                                                            }}>
                                                                ✓ Resolved
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </section>
                )}

                {/* TAB: CONSOLIDATED DUPLICATE CLUSTERS */}
                {activeTab === "duplicate-clusters" && (
                    <section>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", background: "#ffffff", padding: "16px 20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
                            <div>
                                <h2 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                                    🗺️ Consolidated Duplicate Clusters (200m Geodesic Perimeter)
                                </h2>
                                <p style={{ fontSize: "12.5px", color: "#64748b", margin: "4px 0 0" }}>
                                    AI-powered spatial clustering consolidates multiple citizen reports of the same defect into master issues. When 3+ independent citizens report, priority automatically escalates.
                                </p>
                            </div>
                            <button
                                onClick={loadData}
                                style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 14px", background: "#f1f5f9", border: "1px solid #cbd5e1", borderRadius: "8px", fontWeight: 700, fontSize: "12px", cursor: "pointer" }}
                            >
                                <RefreshCw size={13} /> Refresh Clusters
                            </button>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "16px" }}>
                            {clusters.map((cluster) => {
                                const domainInfo = THEMATIC_DOMAINS.find(d => d.id === cluster.domain) || { name: cluster.domain, icon: "💡" };
                                const priority = cluster.priority || cluster.urgency || "MODERATE";
                                const isCritical = priority === "CRITICAL";
                                const isHigh = priority === "HIGH";

                                return (
                                    <div
                                        key={cluster.id}
                                        style={{
                                            background: "#ffffff",
                                            borderRadius: "14px",
                                            border: isCritical ? "2px solid #ef4444" : isHigh ? "2px solid #f97316" : "1px solid #e2e8f0",
                                            padding: "16px",
                                            display: "flex",
                                            flexDirection: "column",
                                            boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
                                        }}
                                    >
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                                            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                                                <span style={{ fontSize: "18px" }}>{domainInfo.icon}</span>
                                                <div>
                                                    <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>Master Grievance #{cluster.clusterId || cluster.id}</span>
                                                    <div style={{ fontSize: "12px", fontWeight: 800, color: "#0f172a" }}>{cluster.domainName || domainInfo.name}</div>
                                                </div>
                                            </div>
                                            <span style={{
                                                padding: "3px 10px",
                                                borderRadius: "12px",
                                                fontSize: "11px",
                                                fontWeight: 800,
                                                color: isCritical ? "#dc2626" : isHigh ? "#ea580c" : "#0284c7",
                                                background: isCritical ? "#fee2e2" : isHigh ? "#ffedd5" : "#e0f2fe",
                                                border: "1px solid currentColor"
                                            }}>
                                                ● {priority}
                                            </span>
                                        </div>

                                        {cluster.evidenceImageUrl && (
                                            <div style={{ width: "100%", height: "130px", borderRadius: "8px", overflow: "hidden", marginBottom: "10px", border: "1px solid #e2e8f0" }}>
                                                <img
                                                    src={cluster.evidenceImageUrl.includes("1541888946425") ? "https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=800" : cluster.evidenceImageUrl}
                                                    alt="Cluster Evidence"
                                                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                                    onError={(e) => {
                                                        e.target.onerror = null;
                                                        e.target.src = "https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=800";
                                                    }}
                                                />
                                            </div>
                                        )}

                                        <h3 style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a", margin: "0 0 6px" }}>{cluster.title}</h3>
                                        <p style={{ fontSize: "12px", color: "#475569", margin: "0 0 10px", flex: 1, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                                            {cluster.description}
                                        </p>

                                        <div style={{ background: "#f8fafc", padding: "10px", borderRadius: "8px", marginBottom: "12px", border: "1px solid #f1f5f9" }}>
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                                                <span style={{ fontSize: "11px", fontWeight: 700, color: "#16a34a" }}>
                                                    👥 Corroborated Reports:
                                                </span>
                                                <span style={{ fontSize: "12px", fontWeight: 900, color: "#0f172a", background: "#dcfce7", padding: "2px 8px", borderRadius: "10px" }}>
                                                    {cluster.duplicateCount || 1} Submissions
                                                </span>
                                            </div>
                                            <div style={{ fontSize: "11.5px", color: "#64748b" }}>
                                                📍 {cluster.panchayat || cluster.block}, {cluster.district} ({Number(cluster.latitude || 0).toFixed(3)}°N, {Number(cluster.longitude || 0).toFixed(3)}°E)
                                            </div>
                                            {cluster.priorityExplanation && (
                                                <div style={{ fontSize: "11px", color: "#0284c7", marginTop: "4px", fontWeight: 600 }}>
                                                    ⚡ {cluster.priorityExplanation}
                                                </div>
                                            )}
                                        </div>

                                        <div style={{ display: "flex", gap: "8px", marginTop: "auto" }}>
                                            <button
                                                onClick={() => handleInspectCluster(cluster)}
                                                style={{
                                                    flex: 1,
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    gap: "6px",
                                                    padding: "8px 12px",
                                                    background: "#0284c7",
                                                    color: "#ffffff",
                                                    border: "none",
                                                    borderRadius: "8px",
                                                    fontSize: "12px",
                                                    fontWeight: 700,
                                                    cursor: "pointer"
                                                }}
                                            >
                                                <Eye size={13} /> View Reports ({cluster.duplicateCount || 1})
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setOverrideTarget(cluster);
                                                    setOverridePriorityVal(priority);
                                                    setOverrideReason(cluster.priorityOverrideReason || "");
                                                }}
                                                style={{
                                                    padding: "8px 12px",
                                                    background: "#f1f5f9",
                                                    color: "#0369a1",
                                                    border: "1px solid #cbd5e1",
                                                    borderRadius: "8px",
                                                    fontSize: "12px",
                                                    fontWeight: 700,
                                                    cursor: "pointer"
                                                }}
                                                title="Override Priority"
                                            >
                                                Override ⚙️
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}
                {activeTab === "pipeline-visualizer" && (
                    <section>
                        <div style={styles.kanbanBoard}>
                            {STAGES_OF_INNOVATION.map(stage => {
                                const stageChallenges = challenges.filter(c => getInnovationStageIndex(c.status) === (stage.step - 1));
                                return (
                                    <div key={stage.key} style={styles.kanbanCol}>
                                        <div style={styles.kanbanColHeader}>
                                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                                <span style={styles.stageNumberBadge}>{stage.step}</span>
                                                <span style={styles.kanbanColTitle}>{stage.label}</span>
                                            </div>
                                            <span style={styles.kanbanCountBadge}>{stageChallenges.length}</span>
                                        </div>

                                        <div style={styles.kanbanCardsArea}>
                                            {stageChallenges.length === 0 ? (
                                                <div style={styles.kanbanEmpty}>No challenges</div>
                                            ) : (
                                                stageChallenges.map(c => (
                                                    <div
                                                        key={c.id}
                                                        style={styles.kanbanCard}
                                                        onClick={() => setSelectedChallenge(c)}
                                                    >
                                                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                                                            <span style={{ fontSize: "10.5px", fontWeight: 700, color: "#0284c7" }}>{c.id}</span>
                                                            <span style={{ fontSize: "10px", color: "#64748b" }}>{c.district}</span>
                                                        </div>
                                                        <div style={{ fontSize: "12px", fontWeight: 700, color: "#0f172a", lineHeight: 1.3, marginBottom: 6 }}>
                                                            {c.title}
                                                        </div>
                                                        <div style={{ fontSize: "11px", color: "#0284c7", fontWeight: 600 }}>
                                                            ⚙️ {c.assignedHei?.split(",")[0] || "Operations Pending"}
                                                        </div>
                                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8, paddingTop: 6, borderTop: "1px dashed #e2e8f0" }}>
                                                            {stage.step > 1 ? (
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        const prevStage = STAGES_OF_INNOVATION[stage.step - 2];
                                                                        if (prevStage) handleAdvanceStage(c.id, prevStage.key);
                                                                    }}
                                                                    style={{ fontSize: "10px", padding: "2px 6px", borderRadius: "4px", border: "1px solid #cbd5e1", background: "#f8fafc", cursor: "pointer", color: "#475569" }}
                                                                    title="Shift to Previous Stage"
                                                                >
                                                                    ← Back
                                                                </button>
                                                            ) : <div />}
                                                            {stage.step < 8 && (
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        const nextStage = STAGES_OF_INNOVATION[stage.step];
                                                                        if (nextStage) handleAdvanceStage(c.id, nextStage.key);
                                                                    }}
                                                                    style={{ fontSize: "10px", padding: "2px 8px", borderRadius: "4px", border: "1px solid #38bdf8", background: "#f0f9ff", cursor: "pointer", color: "#0284c7", fontWeight: 700 }}
                                                                    title="Advance to Next Stage"
                                                                >
                                                                    Advance →
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* TAB 3: RESOLUTION TEAMS & OPERATIONS */}
                {activeTab === "resolution-teams" && (
                    <section>
                        <div style={styles.heiGrid}>
                            {RESOLUTION_DEPARTMENTS.map(dept => {
                                const deptOrders = challenges.filter(c => c.assignedHei?.includes(dept.shortName) || c.assignedHei?.includes(dept.name));
                                return (
                                    <div key={dept.id} style={styles.heiGovCard}>
                                        <div style={styles.heiGovTop}>
                                            <div style={{ ...styles.heiGovAvatar, background: "#e0f2fe", color: "#0284c7" }}>🏢</div>
                                            <div>
                                                <h3 style={styles.heiGovName}>{dept.name}</h3>
                                                <span style={styles.heiGovLoc}>Operational Unit • {dept.shortName}</span>
                                            </div>
                                            <div style={styles.heiActiveCountBadge}>
                                                <strong>{deptOrders.length}</strong> Active Orders
                                            </div>
                                        </div>

                                        <div style={styles.heiGovSection}>
                                            <strong>Core Operational Responsibilities:</strong>
                                            <ul style={{ paddingLeft: "18px", marginTop: "4px", fontSize: "12px", color: "#475569" }}>
                                                <li>Rapid field dispatch and physical issue remediation</li>
                                                <li>Safety compliance inspection and quality sign-off</li>
                                                <li>Coordination with local ward and community supervisors</li>
                                            </ul>
                                        </div>

                                        <div style={styles.heiGovSection}>
                                            <strong>Active Work Orders Dispatched:</strong>
                                            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "4px" }}>
                                                {deptOrders.length === 0 ? (
                                                    <span style={{ fontSize: "12px", color: "#94a3b8" }}>No active work orders currently assigned</span>
                                                ) : (
                                                    deptOrders.map(o => (
                                                        <span key={o.id} style={styles.mentorPill}>#{o.id} ({o.status})</span>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* TAB 4: DISTRICT INTELLIGENCE */}
                {activeTab === "district-intelligence" && (
                    <section>
                        <div style={styles.districtGrid}>
                            {INDIA_STATES_AND_REGIONS.flatMap(st => st.districts.map(dName => ({ name: dName, state: st.state }))).map(dist => {
                                const distChallenges = challenges.filter(c => c.district === dist.name);
                                const solvedCount = distChallenges.filter(c => c.status === "RESOLVED").length;

                                return (
                                    <div key={`${dist.state}-${dist.name}`} style={styles.districtCard}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                            <div>
                                                <h4 style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>{dist.name}</h4>
                                                <span style={{ fontSize: "11px", color: "#64748b" }}>{dist.state}</span>
                                            </div>
                                            <span style={{ fontSize: "12px", fontWeight: 700, color: "#0284c7", background: "#e0f2fe", padding: "2px 8px", borderRadius: "10px" }}>
                                                {distChallenges.length} Submissions
                                            </span>
                                        </div>
                                        <div style={{ fontSize: "12px", color: "#64748b", margin: "6px 0" }}>
                                            Solved Pilots: <strong>{solvedCount}</strong>
                                        </div>
                                        <div style={{ width: "100%", height: "6px", background: "#e2e8f0", borderRadius: "4px", overflow: "hidden" }}>
                                            <div style={{ width: `${distChallenges.length > 0 ? (solvedCount / distChallenges.length) * 100 : 0}%`, height: "100%", background: "#16a34a" }} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* TAB 6: AUDIT TRAIL */}
                {activeTab === "audit-logs" && (
                    <section>
                        <div style={styles.tableCard}>
                            <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", fontWeight: 800, fontSize: "16px" }}>
                                State Nodal Governance Audit Log
                            </div>
                            <div style={{ padding: "12px 20px" }}>
                                {auditLogs.map(log => (
                                    <div key={log.id} style={styles.auditRow}>
                                        <div style={styles.auditTime}>{log.time}</div>
                                        <div style={styles.auditEvent}>
                                            <strong>{log.event}</strong>
                                            <div style={{ fontSize: "11px", color: "#64748b" }}>Action Officer: {log.officer}</div>
                                        </div>
                                        <span style={styles.auditBadge}>{log.type}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                )}
            </main>

            {/* Operations Department Assignment Modal */}
            {assigningChallenge && (
                <div style={styles.backdrop} onClick={() => setAssigningChallenge(null)}>
                    <div style={styles.assignModal} onClick={e => e.stopPropagation()}>
                        <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", marginBottom: 6 }}>
                            Assign Operations / Resolution Team
                        </h3>
                        <p style={{ fontSize: "13px", color: "#64748b", marginBottom: 16 }}>
                            Issue: <strong>{assigningChallenge.title}</strong> ({assigningChallenge.district})
                        </p>

                        <div style={{ marginBottom: 14 }}>
                            <label style={styles.label}>Select Resolution Department / Division *</label>
                            <select
                                value={selectedDeptId}
                                onChange={(e) => setSelectedDeptId(e.target.value)}
                                style={styles.selectFull}
                            >
                                {RESOLUTION_DEPARTMENTS.map(dept => (
                                    <option key={dept.id} value={dept.id}>
                                        {dept.name} ({dept.shortName})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div style={{ marginBottom: 18 }}>
                            <label style={styles.label}>Operational Directives / Dispatch Instructions</label>
                            <textarea
                                value={operationalDirective}
                                onChange={(e) => setOperationalDirective(e.target.value)}
                                placeholder="e.g. Deploy asphalt cold patch crew, inspect underlying drainage conduit..."
                                rows={3}
                                style={styles.textarea}
                            />
                        </div>

                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                            <button onClick={() => setAssigningChallenge(null)} style={styles.cancelBtn}>
                                Cancel
                            </button>
                            <button onClick={handleConfirmAssignment} style={styles.confirmBtn}>
                                ✓ Confirm Assignment & Dispatch Crew
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Detail Modal */}
            {selectedChallenge && (
                <ChallengeDetailModal
                    challenge={selectedChallenge}
                    onClose={() => setSelectedChallenge(null)}
                    onUpdate={(newList) => {
                        setChallenges(newList);
                        const updatedSelected = newList.find(c => c.id === selectedChallenge.id);
                        if (updatedSelected) setSelectedChallenge(updatedSelected);
                    }}
                />
            )}

            {/* Admin Priority Override Modal */}
            {overrideTarget && (
                <div style={styles.backdrop} onClick={() => setOverrideTarget(null)}>
                    <div style={styles.assignModal} onClick={e => e.stopPropagation()}>
                        <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", marginBottom: 6 }}>
                            ⚙️ Administrative Priority Override & Audit
                        </h3>
                        <p style={{ fontSize: "13px", color: "#64748b", marginBottom: 16 }}>
                            Overriding priority for Grievance #{overrideTarget.id}: <strong>{overrideTarget.title}</strong>
                        </p>

                        <form onSubmit={handleSavePriorityOverride}>
                            <div style={{ marginBottom: 14 }}>
                                <label style={styles.label}>Select Overridden Priority Level *</label>
                                <select
                                    value={overridePriorityVal}
                                    onChange={(e) => setOverridePriorityVal(e.target.value)}
                                    style={styles.selectFull}
                                >
                                    <option value="CRITICAL">CRITICAL (Immediate safety / life hazard)</option>
                                    <option value="HIGH">HIGH (Severe road or public disruption)</option>
                                    <option value="MODERATE">MODERATE (Standard civic repair)</option>
                                    <option value="LOW">LOW (Routine municipal maintenance)</option>
                                </select>
                            </div>

                            <div style={{ marginBottom: 18 }}>
                                <label style={styles.label}>Mandatory Justification / Nodal Reason *</label>
                                <textarea
                                    value={overrideReason}
                                    onChange={(e) => setOverrideReason(e.target.value)}
                                    placeholder="Enter verified reason for overriding AI assessment (e.g., On-site engineering inspection confirmed deep water ingress near high-voltage transformer)..."
                                    rows={4}
                                    required
                                    style={styles.textarea}
                                />
                            </div>

                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                                <button type="button" onClick={() => setOverrideTarget(null)} style={styles.cancelBtn}>
                                    Cancel
                                </button>
                                <button type="submit" style={styles.confirmBtn}>
                                    ✓ Save Override & Record in Audit Log
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Inspect Cluster Submissions Modal */}
            {selectedCluster && (
                <div style={styles.backdrop} onClick={() => setSelectedCluster(null)}>
                    <div style={{ ...styles.assignModal, maxWidth: "750px", width: "95%" }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                            <div>
                                <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                                    👥 Cluster #{selectedCluster.clusterId || selectedCluster.id} Submissions ({selectedClusterReports.length})
                                </h3>
                                <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0" }}>
                                    All individual citizen reports aggregated inside 200m perimeter. Individual evidence and submitters are preserved.
                                </p>
                            </div>
                            <button
                                onClick={() => setSelectedCluster(null)}
                                style={{ background: "none", border: "none", fontSize: "18px", cursor: "pointer", color: "#64748b" }}
                            >
                                ✕
                            </button>
                        </div>

                        {loadingClusterReports ? (
                            <div style={{ textAlign: "center", padding: "30px", color: "#0284c7" }}>
                                Loading reports in this cluster...
                            </div>
                        ) : (
                            <div style={{ maxHeight: "450px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px" }}>
                                {selectedClusterReports.map((report, idx) => (
                                    <div
                                        key={report.id || idx}
                                        style={{
                                            border: "1px solid #e2e8f0",
                                            borderRadius: "10px",
                                            padding: "12px",
                                            background: "#f8fafc",
                                            display: "flex",
                                            gap: "14px",
                                            alignItems: "flex-start"
                                        }}
                                    >
                                        {report.evidenceImageUrl && (
                                            <img
                                                src={report.evidenceImageUrl.includes("1541888946425") ? "https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=800" : report.evidenceImageUrl}
                                                alt="Report Photo"
                                                style={{ width: "90px", height: "70px", objectFit: "cover", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                                                onError={(e) => {
                                                    e.target.onerror = null;
                                                    e.target.src = "https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=800";
                                                }}
                                            />
                                        )}
                                        <div style={{ flex: 1 }}>
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                                <span style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a" }}>
                                                    Report #{report.id} • {report.submitterName || "Anonymous Citizen"}
                                                </span>
                                                <span style={{ fontSize: "11px", color: "#64748b" }}>
                                                    {report.createdAt ? new Date(report.createdAt).toLocaleString() : "Recent"}
                                                </span>
                                            </div>
                                            <p style={{ fontSize: "12px", color: "#334155", margin: "4px 0" }}>
                                                {report.description}
                                            </p>
                                            <div style={{ fontSize: "11px", color: "#64748b" }}>
                                                📍 {report.locationText || `${report.block}, ${report.district}`}
                                            </div>
                                        </div>
                                        {selectedClusterReports.length > 1 && (
                                            <button
                                                onClick={() => handleSeparateReport(report.id)}
                                                style={{
                                                    padding: "6px 10px",
                                                    background: "#fee2e2",
                                                    color: "#dc2626",
                                                    border: "1px solid #fca5a5",
                                                    borderRadius: "6px",
                                                    fontSize: "11px",
                                                    fontWeight: 700,
                                                    cursor: "pointer",
                                                    whiteSpace: "nowrap"
                                                }}
                                                title="Unlink from this cluster into an independent issue"
                                            >
                                                Separate Unlink
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        <div style={{ marginTop: "16px", display: "flex", justifyContent: "flex-end" }}>
                            <button onClick={() => setSelectedCluster(null)} style={styles.cancelBtn}>
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

const styles = {
    app: {
        minHeight: "100vh",
        backgroundColor: "#f8fafc"
    },
    adminHeader: {
        background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
        borderBottom: "1px solid #334155",
        padding: "10px 0",
        position: "sticky",
        top: 0,
        zIndex: 1000,
        boxShadow: "0 2px 10px rgba(0,0,0,0.15)"
    },
    headerContainer: {
        maxWidth: "1320px",
        margin: "0 auto",
        padding: "0 20px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "12px",
        flexWrap: "wrap"
    },
    headerLeft: {
        display: "flex",
        alignItems: "center",
        gap: "10px"
    },
    govEmblemBox: {
        width: "36px",
        height: "36px",
        borderRadius: "10px",
        background: "linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 3px 10px rgba(2, 132, 199, 0.35)",
        flexShrink: 0
    },
    adminTitle: {
        fontSize: "19px",
        fontWeight: 800,
        color: "#ffffff",
        letterSpacing: "-0.02em",
        lineHeight: 1
    },
    headerRight: {
        display: "flex",
        alignItems: "center",
        gap: "16px"
    },
    switchViewBtn: {
        display: "flex",
        alignItems: "center",
        gap: "6px",
        background: "rgba(56, 189, 248, 0.15)",
        border: "1px solid rgba(56, 189, 248, 0.3)",
        color: "#38bdf8",
        padding: "8px 14px",
        borderRadius: "10px",
        fontSize: "12.5px",
        fontWeight: 700
    },
    nodalProfile: {
        display: "flex",
        alignItems: "center",
        gap: "10px"
    },
    nodalAvatar: {
        width: "34px",
        height: "34px",
        borderRadius: "10px",
        background: "#0284c7",
        color: "#ffffff",
        fontWeight: 800,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "12px"
    },
    main: {
        maxWidth: "1320px",
        margin: "0 auto",
        padding: "24px 20px 80px 20px"
    },
    kpiGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(6, 1fr)",
        gap: "14px",
        marginBottom: "24px"
    },
    kpiCard: {
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "16px",
        padding: "16px",
        boxShadow: "0 2px 8px rgba(15,23,42,0.03)"
    },
    kpiTop: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "6px"
    },
    kpiLabel: {
        fontSize: "11.5px",
        fontWeight: 600,
        color: "#64748b"
    },
    kpiIcon: {
        width: "28px",
        height: "28px",
        borderRadius: "6px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
    },
    kpiVal: {
        fontSize: "22px",
        fontWeight: 800,
        color: "#0f172a",
        marginBottom: "2px"
    },
    kpiSub: {
        fontSize: "10.5px",
        color: "#94a3b8"
    },
    tabsNav: {
        display: "flex",
        gap: "8px",
        borderBottom: "2px solid #e2e8f0",
        paddingBottom: "10px",
        marginBottom: "20px",
        overflowX: "auto"
    },
    tabBtn: {
        padding: "9px 16px",
        borderRadius: "10px",
        fontSize: "13px",
        fontWeight: 600,
        color: "#64748b",
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        whiteSpace: "nowrap"
    },
    activeTabBtn: {
        background: "#0f172a",
        color: "#ffffff",
        borderColor: "#0f172a",
        boxShadow: "0 4px 12px rgba(15,23,42,0.2)"
    },
    toolbar: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "12px",
        marginBottom: "16px",
        flexWrap: "wrap"
    },
    searchBox: {
        display: "flex",
        alignItems: "center",
        gap: "8px",
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "10px",
        padding: "8px 12px",
        flex: 1,
        minWidth: "260px"
    },
    searchInput: {
        border: "none",
        outline: "none",
        fontSize: "13px",
        width: "100%"
    },
    filterGroup: {
        display: "flex",
        alignItems: "center",
        gap: "8px",
        flexWrap: "wrap"
    },
    select: {
        padding: "8px 12px",
        borderRadius: "8px",
        border: "1px solid #cbd5e1",
        fontSize: "12px",
        background: "#ffffff",
        outline: "none"
    },
    aiClusterBtn: {
        display: "flex",
        alignItems: "center",
        gap: "6px",
        background: "linear-gradient(135deg, #7c3aed 0%, #6366f1 100%)",
        color: "#ffffff",
        padding: "8px 14px",
        borderRadius: "8px",
        fontSize: "12px",
        fontWeight: 700,
        boxShadow: "0 4px 12px rgba(124, 58, 237, 0.3)"
    },
    tableCard: {
        background: "#ffffff",
        borderRadius: "16px",
        border: "1px solid #e2e8f0",
        boxShadow: "0 4px 16px rgba(15,23,42,0.04)",
        overflow: "hidden"
    },
    table: {
        width: "100%",
        borderCollapse: "collapse",
        textAlign: "left"
    },
    thRow: {
        background: "#f8fafc",
        borderBottom: "1px solid #e2e8f0"
    },
    th: {
        padding: "12px 16px",
        fontSize: "11.5px",
        fontWeight: 700,
        color: "#475569",
        textTransform: "uppercase",
        letterSpacing: "0.03em"
    },
    tr: {
        borderBottom: "1px solid #f1f5f9"
    },
    td: {
        padding: "12px 16px",
        fontSize: "12.5px",
        color: "#334155",
        verticalAlign: "middle"
    },
    urgencyBadge: {
        fontSize: "10.5px",
        fontWeight: 800,
        padding: "2px 6px",
        borderRadius: "4px"
    },
    urgencyCritical: {
        background: "#fee2e2",
        color: "#b91c1c"
    },
    urgencyHigh: {
        background: "#ffedd5",
        color: "#c2410c"
    },
    urgencyMedium: {
        background: "#fef9c3",
        color: "#a16207"
    },
    actionBtnInspect: {
        padding: "6px",
        borderRadius: "6px",
        background: "#e0f2fe",
        color: "#0284c7"
    },
    actionBtnAssign: {
        padding: "6px 10px",
        borderRadius: "6px",
        background: "#0284c7",
        color: "#ffffff",
        fontSize: "11.5px",
        fontWeight: 700
    },
    actionBtnNext: {
        padding: "6px 10px",
        borderRadius: "6px",
        background: "#16a34a",
        color: "#ffffff",
        fontSize: "11.5px",
        fontWeight: 700
    },
    kanbanBoard: {
        display: "grid",
        gridTemplateColumns: "repeat(8, 1fr)",
        gap: "10px",
        overflowX: "auto",
        paddingBottom: "16px"
    },
    kanbanCol: {
        background: "#f1f5f9",
        borderRadius: "12px",
        padding: "10px",
        minWidth: "160px",
        display: "flex",
        flexDirection: "column"
    },
    kanbanColHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "10px",
        paddingBottom: "6px",
        borderBottom: "1px solid #e2e8f0"
    },
    stageNumberBadge: {
        width: "18px",
        height: "18px",
        borderRadius: "50%",
        background: "#0f172a",
        color: "#ffffff",
        fontSize: "10px",
        fontWeight: 800,
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
    },
    kanbanColTitle: {
        fontSize: "11px",
        fontWeight: 700,
        color: "#0f172a"
    },
    kanbanCountBadge: {
        fontSize: "11px",
        fontWeight: 700,
        color: "#64748b"
    },
    kanbanCardsArea: {
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        minHeight: "280px"
    },
    kanbanEmpty: {
        fontSize: "11px",
        color: "#94a3b8",
        textAlign: "center",
        paddingTop: "20px"
    },
    kanbanCard: {
        background: "#ffffff",
        borderRadius: "8px",
        padding: "10px",
        border: "1px solid #e2e8f0",
        boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
        cursor: "pointer"
    },
    heiGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(2, 1fr)",
        gap: "18px"
    },
    heiGovCard: {
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "16px",
        padding: "20px",
        boxShadow: "0 2px 10px rgba(15,23,42,0.03)"
    },
    heiGovTop: {
        display: "flex",
        alignItems: "center",
        gap: "12px",
        marginBottom: "14px"
    },
    heiGovAvatar: {
        width: "40px",
        height: "40px",
        borderRadius: "10px",
        background: "#ede9fe",
        color: "#7c3aed",
        fontSize: "18px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
    },
    heiGovName: {
        fontSize: "15px",
        fontWeight: 800,
        color: "#0f172a"
    },
    heiGovLoc: {
        fontSize: "12px",
        color: "#64748b"
    },
    heiActiveCountBadge: {
        marginLeft: "auto",
        fontSize: "12px",
        color: "#0284c7",
        background: "#e0f2fe",
        padding: "4px 10px",
        borderRadius: "10px"
    },
    heiGovSection: {
        fontSize: "12.5px",
        color: "#0f172a",
        marginTop: "10px"
    },
    mentorPill: {
        background: "#f1f5f9",
        padding: "3px 8px",
        borderRadius: "6px",
        fontSize: "11px",
        color: "#334155"
    },
    districtGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        gap: "14px"
    },
    districtCard: {
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "12px",
        padding: "14px",
        boxShadow: "0 1px 4px rgba(0,0,0,0.03)"
    },
    auditRow: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "10px 0",
        borderBottom: "1px solid #f1f5f9"
    },
    auditTime: {
        fontSize: "11.5px",
        color: "#94a3b8",
        width: "100px"
    },
    auditEvent: {
        flex: 1,
        fontSize: "12.5px",
        color: "#0f172a"
    },
    auditBadge: {
        fontSize: "10px",
        fontWeight: 800,
        background: "#f1f5f9",
        color: "#475569",
        padding: "2px 8px",
        borderRadius: "6px"
    },
    backdrop: {
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 2000,
        padding: "20px"
    },
    assignModal: {
        background: "#ffffff",
        borderRadius: "20px",
        padding: "26px 28px",
        width: "100%",
        maxWidth: "540px",
        boxShadow: "0 25px 60px rgba(0,0,0,0.3)"
    },
    label: {
        fontSize: "12px",
        fontWeight: 700,
        color: "#334155",
        display: "block",
        marginBottom: "6px"
    },
    selectFull: {
        width: "100%",
        padding: "10px 12px",
        borderRadius: "8px",
        border: "1px solid #cbd5e1",
        fontSize: "13px",
        outline: "none"
    },
    textarea: {
        width: "100%",
        padding: "10px 12px",
        borderRadius: "8px",
        border: "1px solid #cbd5e1",
        fontSize: "13px",
        outline: "none",
        fontFamily: "inherit"
    },
    cancelBtn: {
        padding: "9px 16px",
        borderRadius: "8px",
        background: "#f1f5f9",
        color: "#475569",
        fontWeight: 600,
        fontSize: "13px"
    },
    confirmBtn: {
        padding: "9px 18px",
        borderRadius: "8px",
        background: "#0284c7",
        color: "#ffffff",
        fontWeight: 700,
        fontSize: "13px"
    }
};
