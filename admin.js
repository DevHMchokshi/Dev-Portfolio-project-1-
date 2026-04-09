// ============================================================
//  KKC JEWELLERS — Admin Dashboard Logic
//  Loads all users from Firestore, renders the users table
// ============================================================

import { db } from "./firebase-config.js";
import { requireAdmin } from "./auth.js";
import {
    collection,
    getDocs,
    orderBy,
    query
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

requireAdmin(async (adminUser, adminData) => {
    // Show admin name
    const nameEl = document.getElementById("admin-name");
    if (nameEl) nameEl.textContent = adminData.name || adminUser.email;

    // Load all users
    const tbody = document.getElementById("users-tbody");
    const countEl = document.getElementById("users-count");
    const loadingEl = document.getElementById("table-loading");

    try {
        const q = query(collection(db, "users"), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);

        if (loadingEl) loadingEl.style.display = "none";

        if (countEl) countEl.textContent = snap.size;

        if (snap.empty) {
            tbody.innerHTML = `<tr><td colspan="5" class="empty-row">No users registered yet.</td></tr>`;
            return;
        }

        tbody.innerHTML = "";
        let index = 1;
        snap.forEach((docSnap) => {
            const d = docSnap.data();
            const row = document.createElement("tr");

            const joined = d.createdAt?.toDate
                ? d.createdAt.toDate().toLocaleDateString("en-IN", {
                    day: "2-digit", month: "short", year: "numeric"
                })
                : "—";

            row.innerHTML = `
        <td>${index++}</td>
        <td>${escapeHtml(d.name || "—")}</td>
        <td>${escapeHtml(d.email || "—")}</td>
        <td><span class="role-badge role-${d.role || 'user'}">${d.role || "user"}</span></td>
        <td>${joined}</td>
      `;
            tbody.appendChild(row);
        });

    } catch (err) {
        if (loadingEl) loadingEl.textContent = "Failed to load users. Check Firestore rules.";
        console.error("Admin fetch error:", err);
    }
});

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}
