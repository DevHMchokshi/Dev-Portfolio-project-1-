// ============================================================
//  KKC JEWELLERS — Authentication Logic
//  Handles: signup, login, logout, auth state, role redirect
// ============================================================

import { auth, db } from "./firebase-config.js";
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import {
    doc,
    setDoc,
    getDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// ── Helpers ──────────────────────────────────────────────────
function showError(id, message) {
    const el = document.getElementById(id);
    if (el) { el.textContent = message; el.style.display = "block"; }
}

function showLoading(btnId, loading) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.disabled = loading;
    btn.textContent = loading ? "Please wait…" : btn.dataset.label;
}

// ── SIGN UP ───────────────────────────────────────────────────
const signupForm = document.getElementById("signup-form");
if (signupForm) {
    const btn = document.getElementById("signup-btn");
    if (btn) btn.dataset.label = btn.textContent;

    signupForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = document.getElementById("signup-name").value.trim();
        const email = document.getElementById("signup-email").value.trim();
        const password = document.getElementById("signup-password").value;

        if (!name || !email || !password) {
            showError("signup-error", "Please fill in all fields.");
            return;
        }
        if (password.length < 6) {
            showError("signup-error", "Password must be at least 6 characters.");
            return;
        }

        showLoading("signup-btn", true);
        try {
            const { user } = await createUserWithEmailAndPassword(auth, email, password);
            // Save user profile to Firestore
            await setDoc(doc(db, "users", user.uid), {
                name,
                email,
                role: "user",
                createdAt: serverTimestamp()
            });
            window.location.href = "dashboard.html";
        } catch (err) {
            showLoading("signup-btn", false);
            showError("signup-error", friendlyError(err.code));
        }
    });
}

// ── LOGIN ─────────────────────────────────────────────────────
const loginForm = document.getElementById("login-form");
if (loginForm) {
    const btn = document.getElementById("login-btn");
    if (btn) btn.dataset.label = btn.textContent;

    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = document.getElementById("login-email").value.trim();
        const password = document.getElementById("login-password").value;

        if (!email || !password) {
            showError("login-error", "Please enter your email and password.");
            return;
        }

        showLoading("login-btn", true);
        try {
            const { user } = await signInWithEmailAndPassword(auth, email, password);
            // Check role — redirect admin to admin.html
            const snap = await getDoc(doc(db, "users", user.uid));
            if (snap.exists() && snap.data().role === "admin") {
                window.location.href = "admin.html";
            } else {
                window.location.href = "dashboard.html";
            }
        } catch (err) {
            showLoading("login-btn", false);
            showError("login-error", friendlyError(err.code));
        }
    });
}

// ── LOGOUT ────────────────────────────────────────────────────
const logoutBtn = document.getElementById("logout-btn");
if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
        await signOut(auth);
        window.location.href = "login.html";
    });
}

// ── AUTH GUARD (called on protected pages) ────────────────────
export function requireAuth(onUser) {
    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            window.location.href = "login.html";
            return;
        }
        const snap = await getDoc(doc(db, "users", user.uid));
        const data = snap.exists() ? snap.data() : {};
        onUser(user, data);
    });
}

// ── ADMIN GUARD ───────────────────────────────────────────────
export function requireAdmin(onUser) {
    onAuthStateChanged(auth, async (user) => {
        if (!user) { window.location.href = "login.html"; return; }
        const snap = await getDoc(doc(db, "users", user.uid));
        const data = snap.exists() ? snap.data() : {};
        if (data.role !== "admin") { window.location.href = "dashboard.html"; return; }
        onUser(user, data);
    });
}

// ── GLOBAL NAVBAR SYNC (for index.html) ──────────────────────
// This automatically updates the navbar if a nav-auth-container is found
onAuthStateChanged(auth, async (user) => {
    const container = document.getElementById("nav-auth-container");
    if (!container) return;

    if (user) {
        const snap = await getDoc(doc(db, "users", user.uid));
        const data = snap.exists() ? snap.data() : {};
        const dashboardUrl = data.role === "admin" ? "admin.html" : "dashboard.html";

        container.innerHTML = `
      <a href="${dashboardUrl}" class="nav-btn-login">My Account</a>
      <button class="nav-btn-signup" id="nav-logout-btn">Log Out</button>
    `;

        document.getElementById("nav-logout-btn").addEventListener("click", async () => {
            await signOut(auth);
            window.location.reload();
        });
    } else {
        container.innerHTML = `
      <a href="login.html" class="nav-btn-login" id="nav-login">Login</a>
      <a href="signup.html" class="nav-btn-signup" id="nav-signup">Sign Up</a>
    `;
    }
});

// ── Friendly error messages ───────────────────────────────────
function friendlyError(code) {
    const messages = {
        "auth/email-already-in-use": "This email is already registered. Try logging in.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/weak-password": "Password is too weak. Use at least 6 characters.",
        "auth/user-not-found": "No account found with this email.",
        "auth/wrong-password": "Incorrect password. Please try again.",
        "auth/invalid-credential": "Incorrect email or password.",
        "auth/too-many-requests": "Too many failed attempts. Please try again later.",
        "auth/network-request-failed": "Network error. Check your internet connection."
    };
    return messages[code] || "Something went wrong. Please try again.";
}
