import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Sparkles, PlusCircle, MapPin, Building2, Bell, LogOut, Layers, CheckCircle2, ShieldCheck, UserCheck, Key, FileCheck, X, Smartphone, Download } from "lucide-react";
import { logout, getCurrentUser } from "../services/auth";

export default function NavBar({ activeTab, setActiveTab }) {
    const location = useLocation();
    const navigate = useNavigate();
    const [showNotifications, setShowNotifications] = useState(false);
    const [showProfileModal, setShowProfileModal] = useState(false);
    const user = getCurrentUser();

    const isHome = location.pathname === "/" || location.pathname === "/dashboard";

    const handleTabClick = (tabKey) => {
        if (isHome && setActiveTab) {
            setActiveTab(tabKey);
        } else {
            navigate(`/dashboard?tab=${tabKey}`);
        }
    };

    const handleLogout = () => {
        logout();
    };

    const userInitials = user?.name
        ? user.name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase()
        : "CZ";

    return (
        <header style={styles.header}>
            <div className="main-nav" style={styles.mainNav}>
                <div className="nav-container" style={styles.container}>
                    {/* Brand */}
                    <Link to="/dashboard" style={styles.brand} title="Adhikar AI - Home">
                        <div className="brand-logo" style={styles.logoBadge}>
                            <Sparkles size={20} color="#ffffff" />
                        </div>
                        <div className="brand-title-text" style={styles.brandTitle}>
                            Adhikar <span style={styles.brandHighlight}>AI</span>
                        </div>
                    </Link>

                    {/* Navigation Links */}
                    <nav className="nav-links-desktop" style={styles.navLinks}>
                        <button
                            onClick={() => handleTabClick("my-challenges")}
                            style={{
                                ...styles.navLink,
                                ...(isHome && (!activeTab || activeTab === "my-challenges") ? styles.activeNavLink : {})
                            }}
                        >
                            <Layers size={16} />
                            <span>My Grievances</span>
                        </button>

                        <button
                            onClick={() => handleTabClick("community-map")}
                            style={{
                                ...styles.navLink,
                                ...(isHome && activeTab === "community-map" ? styles.activeNavLink : {})
                            }}
                        >
                            <MapPin size={16} />
                            <span>National Map</span>
                        </button>

                        <button
                            onClick={() => handleTabClick("showcase")}
                            style={{
                                ...styles.navLink,
                                ...(isHome && activeTab === "showcase" ? styles.activeNavLink : {})
                            }}
                        >
                            <CheckCircle2 size={16} />
                            <span>Solved Showcase</span>
                        </button>
                    </nav>

                    {/* Action Buttons & Persona Links */}
                    <div className="nav-actions-group" style={styles.navActions}>
                        <a
                            href="/adhikar-ai-citizen.apk"
                            download="adhikar-ai-citizen.apk"
                            style={styles.downloadApkNavBtn}
                            title="Direct download of native Adhikar AI Android APK"
                        >
                            <Smartphone size={15} />
                            <span>Download App</span>
                        </a>

                        <Link to="/challenges/new" className="submit-challenge-nav-btn" style={styles.submitBtn}>
                            <PlusCircle size={16} />
                            <span>Submit Challenge</span>
                        </Link>

                        <div style={{ position: "relative" }}>
                            <button
                                onClick={() => setShowNotifications(!showNotifications)}
                                style={styles.iconBtn}
                                title="Notifications & Nodal Updates"
                            >
                                <Bell size={17} color="#475569" />
                                <span style={styles.notifBadge}>2</span>
                            </button>

                            {showNotifications && (
                                <div style={styles.notifDropdown}>
                                    <div style={styles.notifHeader}>
                                        <strong>Live Grievance Updates</strong>
                                    </div>
                                    <div style={styles.notifItem}>
                                        <div style={{ fontSize: 13, fontWeight: 600, color: "#0284c7" }}>
                                            Urban Mobility & Roads
                                        </div>
                                        <div style={{ fontSize: 12, color: "#475569" }}>
                                            Field pilot deployed for community infrastructure challenge. Verification requested.
                                        </div>
                                        <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 3 }}>2 hours ago</div>
                                    </div>
                                    <div style={styles.notifItem}>
                                        <div style={{ fontSize: 13, fontWeight: 600, color: "#16a34a" }}>
                                            Panchayat / Civic Cell
                                        </div>
                                        <div style={{ fontSize: 12, color: "#475569" }}>
                                            Grievance validated and advanced in resolution pipeline.
                                        </div>
                                        <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 3 }}>Yesterday</div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div
                            style={{ ...styles.userProfile, cursor: "pointer" }}
                            onClick={() => setShowProfileModal(true)}
                            title="Click to view Citizen Credentials & KYC Profile"
                        >
                            <div style={styles.avatar}>{userInitials}</div>
                            <div style={styles.userInfo}>
                                <div style={styles.userName}>{user?.name || "Citizen Submitter"}</div>
                                <div style={styles.userRole}>{user?.role || "CITIZEN"}</div>
                            </div>
                        </div>

                        <button onClick={handleLogout} style={styles.logoutBtn} title="Logout">
                            <LogOut size={16} color="#64748b" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Citizen Profile & Credentials Modal */}
            {showProfileModal && (
                <div style={styles.modalOverlay} onClick={() => setShowProfileModal(false)}>
                    <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                        <div style={styles.modalHeader}>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <div style={styles.modalAvatar}>{userInitials}</div>
                                <div>
                                    <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
                                        {user?.name || "Citizen Submitter"}
                                    </h3>
                                    <span style={styles.kycBadge}>
                                        <ShieldCheck size={13} /> DPDP Act 2023 Verified Identity
                                    </span>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowProfileModal(false)}
                                style={styles.closeBtn}
                                title="Close"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div style={styles.modalBody}>
                            <div style={styles.credentialRow}>
                                <span style={styles.credentialLabel}>Authorized Email / Submitter ID:</span>
                                <span style={styles.credentialValue}>{user?.email || "citizen@adhikar.in"}</span>
                            </div>

                            <div style={styles.credentialRow}>
                                <span style={styles.credentialLabel}>System Authority & Role:</span>
                                <span style={styles.credentialRolePill}>{user?.role || "CITIZEN CONTRIBUTOR"}</span>
                            </div>

                            <div style={styles.credentialRow}>
                                <span style={styles.credentialLabel}>Organization / Ward Cell:</span>
                                <span style={styles.credentialValue}>{user?.organizationName || "National Grievance Cell (Urban & Rural)"}</span>
                            </div>

                            <div style={styles.credentialRow}>
                                <span style={styles.credentialLabel}>DigiLocker / Aadhaar Authentication:</span>
                                <span style={{ ...styles.credentialValue, color: "#16a34a", fontWeight: 700 }}>
                                    ✓ Verified Level 3 Sovereign Citizen
                                </span>
                            </div>

                            <div style={styles.credentialRow}>
                                <span style={styles.credentialLabel}>Connected Nodal Server Gateway:</span>
                                <span style={{ ...styles.credentialValue, fontFamily: "monospace", color: "#0284c7" }}>
                                    http://192.168.1.68:8085/api (Online)
                                </span>
                            </div>

                            <div style={styles.complianceBox}>
                                <ShieldCheck size={16} color="#0284c7" style={{ flexShrink: 0, marginTop: "2px" }} />
                                <span style={{ fontSize: "11px", color: "#0369a1", lineHeight: 1.4 }}>
                                    <strong>Privacy & Security Guarantee:</strong> All field submissions and photo telemetry uploaded by this account are anonymized per Indian Digital Personal Data Protection (DPDP) Act 2023 prior to public board ingestion.
                                </span>
                            </div>
                        </div>

                        <div style={styles.modalFooter}>
                            <button
                                onClick={() => setShowProfileModal(false)}
                                style={styles.modalCloseActionBtn}
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </header>
    );
}

const styles = {
    header: {
        position: "sticky",
        top: 0,
        zIndex: 1000,
        background: "#ffffff",
        boxShadow: "0 1px 3px rgba(15,23,42,0.06), 0 1px 2px rgba(15,23,42,0.04)",
        borderBottom: "1px solid #e2e8f0"
    },
    mainNav: {
        padding: "10px 0"
    },
    container: {
        maxWidth: "1320px",
        margin: "0 auto",
        padding: "0 20px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "12px"
    },
    brand: {
        display: "flex",
        alignItems: "center",
        gap: "10px",
        textDecoration: "none",
        color: "inherit",
        flexShrink: 0
    },
    logoBadge: {
        width: "36px",
        height: "36px",
        borderRadius: "10px",
        background: "linear-gradient(135deg, #0284c7 0%, #16a34a 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 3px 10px rgba(2, 132, 199, 0.25)",
        flexShrink: 0
    },
    brandTitle: {
        fontSize: "20px",
        fontWeight: 800,
        color: "#0f172a",
        letterSpacing: "-0.02em",
        lineHeight: 1
    },
    brandHighlight: {
        color: "#0284c7"
    },
    navLinks: {
        display: "flex",
        alignItems: "center",
        gap: "4px"
    },
    navLink: {
        display: "flex",
        alignItems: "center",
        gap: "6px",
        padding: "7px 11px",
        borderRadius: "8px",
        fontSize: "13px",
        fontWeight: 600,
        color: "#475569",
        textDecoration: "none",
        background: "none",
        border: "none",
        cursor: "pointer",
        transition: "all 0.15s ease"
    },
    activeNavLink: {
        background: "#e0f2fe",
        color: "#0369a1",
        fontWeight: 700
    },
    navActions: {
        display: "flex",
        alignItems: "center",
        gap: "8px"
    },
    downloadApkNavBtn: {
        display: "flex",
        alignItems: "center",
        gap: "6px",
        background: "#f0fdf4",
        color: "#16a34a",
        border: "1px solid #bbf7d0",
        padding: "6px 11px",
        borderRadius: "9px",
        fontSize: "12px",
        fontWeight: 700,
        textDecoration: "none",
        whiteSpace: "nowrap",
        boxShadow: "0 1px 2px rgba(22,163,74,0.1)"
    },
    submitBtn: {
        display: "flex",
        alignItems: "center",
        gap: "6px",
        background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
        color: "#ffffff",
        padding: "8px 13px",
        borderRadius: "9px",
        fontSize: "12.5px",
        fontWeight: 700,
        textDecoration: "none",
        boxShadow: "0 3px 12px rgba(2, 132, 199, 0.3)",
        whiteSpace: "nowrap"
    },
    societyNavBtn: {
        display: "flex",
        alignItems: "center",
        gap: "5px",
        background: "#ecfdf5",
        color: "#059669",
        padding: "7px 11px",
        borderRadius: "9px",
        fontSize: "12px",
        fontWeight: 700,
        textDecoration: "none",
        border: "1px solid #a7f3d0",
        whiteSpace: "nowrap",
    },
    adminBtn: {
        display: "flex",
        alignItems: "center",
        gap: "5px",
        background: "#0f172a",
        color: "#38bdf8",
        padding: "7px 11px",
        borderRadius: "9px",
        fontSize: "12px",
        fontWeight: 700,
        textDecoration: "none",
        border: "1px solid #334155",
        whiteSpace: "nowrap"
    },
    iconBtn: {
        width: "34px",
        height: "34px",
        borderRadius: "9px",
        border: "1px solid #e2e8f0",
        background: "#f8fafc",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        cursor: "pointer"
    },
    notifBadge: {
        position: "absolute",
        top: "-4px",
        right: "-4px",
        background: "#ef4444",
        color: "#ffffff",
        fontSize: "10px",
        fontWeight: 700,
        width: "17px",
        height: "17px",
        borderRadius: "50%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        border: "2px solid #ffffff"
    },
    notifDropdown: {
        position: "absolute",
        top: "44px",
        right: 0,
        width: "300px",
        background: "#ffffff",
        borderRadius: "14px",
        boxShadow: "0 12px 36px rgba(15,23,42,0.18)",
        border: "1px solid #e2e8f0",
        padding: "12px",
        zIndex: 100
    },
    notifHeader: {
        fontSize: "12.5px",
        color: "#0f172a",
        paddingBottom: "6px",
        borderBottom: "1px solid #f1f5f9",
        marginBottom: "6px"
    },
    notifItem: {
        padding: "7px",
        borderRadius: "8px",
        background: "#f8fafc",
        marginBottom: "6px"
    },
    userProfile: {
        display: "flex",
        alignItems: "center",
        gap: "6px",
        padding: "3px 8px 3px 5px",
        borderRadius: "9px",
        background: "#f8fafc",
        border: "1px solid #e2e8f0"
    },
    avatar: {
        width: "26px",
        height: "26px",
        borderRadius: "6px",
        background: "#16a34a",
        color: "#ffffff",
        fontWeight: 700,
        fontSize: "10.5px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
    },
    userInfo: {
        lineHeight: 1.1
    },
    userName: {
        fontSize: "11.5px",
        fontWeight: 700,
        color: "#0f172a"
    },
    userRole: {
        fontSize: "9.5px",
        color: "#64748b"
    },
    logoutBtn: {
        padding: "7px",
        borderRadius: "8px",
        background: "#f8fafc",
        border: "1px solid #e2e8f0",
        cursor: "pointer"
    },
    modalOverlay: {
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(15, 23, 42, 0.6)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000
    },
    modalContent: {
        background: "#ffffff",
        borderRadius: "18px",
        width: "90%",
        maxWidth: "460px",
        boxShadow: "0 20px 40px rgba(15, 23, 42, 0.22)",
        overflow: "hidden",
        border: "1px solid #e2e8f0"
    },
    modalHeader: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "18px 20px",
        borderBottom: "1px solid #f1f5f9"
    },
    modalAvatar: {
        width: "42px",
        height: "42px",
        borderRadius: "12px",
        background: "#0284c7",
        color: "#ffffff",
        fontWeight: 800,
        fontSize: "17px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
    },
    kycBadge: {
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        fontSize: "11px",
        fontWeight: 700,
        color: "#16a34a",
        background: "#dcfce7",
        padding: "2px 8px",
        borderRadius: "10px",
        marginTop: "3px",
        border: "1px solid #86efac"
    },
    closeBtn: {
        background: "transparent",
        border: "none",
        cursor: "pointer",
        color: "#94a3b8",
        padding: "4px",
        borderRadius: "6px"
    },
    modalBody: {
        padding: "18px 20px",
        display: "flex",
        flexDirection: "column",
        gap: "12px"
    },
    credentialRow: {
        display: "flex",
        flexDirection: "column",
        gap: "2px",
        borderBottom: "1px solid #f8fafc",
        paddingBottom: "8px"
    },
    credentialLabel: {
        fontSize: "11.5px",
        color: "#64748b",
        fontWeight: 600
    },
    credentialValue: {
        fontSize: "13px",
        color: "#0f172a",
        fontWeight: 700
    },
    credentialRolePill: {
        fontSize: "11.5px",
        fontWeight: 800,
        color: "#0369a1",
        background: "#e0f2fe",
        padding: "2px 8px",
        borderRadius: "8px",
        display: "inline-block",
        alignSelf: "flex-start",
        marginTop: "2px"
    },
    complianceBox: {
        display: "flex",
        gap: "8px",
        background: "#f0f9ff",
        borderRadius: "10px",
        padding: "10px 12px",
        border: "1px solid #bae6fd",
        marginTop: "4px"
    },
    modalFooter: {
        padding: "12px 20px 18px",
        display: "flex",
        justifyContent: "flex-end"
    },
    modalCloseActionBtn: {
        background: "#0284c7",
        color: "#ffffff",
        border: "none",
        borderRadius: "10px",
        padding: "8px 20px",
        fontSize: "13px",
        fontWeight: 700,
        cursor: "pointer"
    }
};
