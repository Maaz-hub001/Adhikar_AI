// Authentication & Session Management Service (Tab-Isolated SessionStorage with Graceful Fallback)

export const AUTH_KEYS = {
    TOKEN: "adhikar_token",
    LEGACY_TOKEN: "sankalp_token",
    USER_EMAIL: "adhikar_user_email",
    USER_NAME: "adhikar_user_name",
    USER_ROLE: "adhikar_user_role",
    ORG_ID: "adhikar_org_id",
    ORG_NAME: "adhikar_org_name"
};

/**
 * Read from sessionStorage first (per-tab isolation), fallback to localStorage
 */
export function getSessionItem(key) {
    try {
        const val = sessionStorage.getItem(key);
        if (val !== null) return val;
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

/**
 * Write to sessionStorage (per-tab) and clean from localStorage to prevent cross-tab contamination
 */
export function setSessionItem(key, value) {
    try {
        sessionStorage.setItem(key, value);
        localStorage.removeItem(key);
    } catch (e) {
        console.warn("Storage write error", e);
    }
}

/**
 * Remove from both sessionStorage and localStorage
 */
export function removeSessionItem(key) {
    try {
        sessionStorage.removeItem(key);
        localStorage.removeItem(key);
    } catch {}
}

/**
 * Save user session safely in tab-scoped sessionStorage
 */
export function saveUserSession(data) {
    if (!data) return;
    if (data.token) setSessionItem(AUTH_KEYS.TOKEN, data.token);
    if (data.email) setSessionItem(AUTH_KEYS.USER_EMAIL, data.email);
    if (data.name) setSessionItem(AUTH_KEYS.USER_NAME, data.name || "User");
    if (data.role) setSessionItem(AUTH_KEYS.USER_ROLE, data.role);
    if (data.organizationId) {
        setSessionItem(AUTH_KEYS.ORG_ID, String(data.organizationId));
    } else {
        removeSessionItem(AUTH_KEYS.ORG_ID);
    }
    if (data.organizationName) {
        setSessionItem(AUTH_KEYS.ORG_NAME, data.organizationName);
    } else {
        removeSessionItem(AUTH_KEYS.ORG_NAME);
    }
}

/**
 * Get current session user details (tab-scoped)
 */
export function getCurrentUser() {
    const token = getSessionItem(AUTH_KEYS.TOKEN) || getSessionItem(AUTH_KEYS.LEGACY_TOKEN);
    const email = getSessionItem(AUTH_KEYS.USER_EMAIL);
    const name = getSessionItem(AUTH_KEYS.USER_NAME) || "User";
    const role = (getSessionItem(AUTH_KEYS.USER_ROLE) || "").toUpperCase();
    const orgId = getSessionItem(AUTH_KEYS.ORG_ID);
    const orgName = getSessionItem(AUTH_KEYS.ORG_NAME);

    if (!token) return null;

    return {
        token,
        email,
        name,
        role,
        organizationId: orgId ? Number(orgId) : null,
        organizationName: orgName
    };
}

/**
 * Check if a token is syntactically a valid JWT and not expired
 */
export function isJwtValid(token) {
    if (!token || typeof token !== "string") return false;
    if (token.startsWith("mock_")) return false; // Strictly disallow mock tokens

    const parts = token.split(".");
    if (parts.length !== 3) return false;

    try {
        const payloadBase64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const payloadJson = decodeURIComponent(
            atob(payloadBase64)
                .split("")
                .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
                .join("")
        );
        const payload = JSON.parse(payloadJson);
        if (payload.exp && Date.now() >= payload.exp * 1000) {
            return false; // Expired
        }
        return true;
    } catch (e) {
        return false;
    }
}

/**
 * Check if the user is authenticated with a non-expired JWT
 */
export function isAuthenticated() {
    const user = getCurrentUser();
    if (!user || !user.token) return false;
    return isJwtValid(user.token);
}

/**
 * Clear all authentication items from current tab and redirect to login
 */
export function logout(redirect = true) {
    Object.values(AUTH_KEYS).forEach((key) => removeSessionItem(key));
    if (redirect) {
        window.location.href = "/login";
    }
}

/**
 * Return the single authoritative landing page for a given role
 */
export function getAuthorizedHomeRoute(role) {
    const r = (role || "").toUpperCase();
    if (r === "CITIZEN" || r === "GRAM_PANCHAYAT") {
        return "/dashboard";
    }
    if (r === "NODAL_ADMIN" || r === "ADMIN" || r === "NODAL_OFFICER" || r === "OFFICER") {
        return "/admin";
    }
    if (r === "SOCIETY_RESIDENT") {
        return "/society/resident";
    }
    if (r === "SOCIETY_MANAGER") {
        return "/society/manager";
    }
    return "/login";
}
