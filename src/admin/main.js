import "../input.css";
import "./admin.css";
import { supabase } from "../lib/supabaseClient.js";

const loginSection = document.getElementById("admin-login");
const panelSection = document.getElementById("admin-panel");
const loginForm = document.getElementById("admin-login-form");
const errorEl = document.getElementById("admin-error");
const emailEl = document.getElementById("admin-user-email");
const signOutBtn = document.getElementById("admin-sign-out");

function showError(message) {
  if (!errorEl) return;
  errorEl.hidden = !message;
  errorEl.textContent = message || "";
}

function setSignedIn(session) {
  const signedIn = Boolean(session);
  loginSection.hidden = signedIn;
  panelSection.hidden = !signedIn;
  if (emailEl) emailEl.textContent = session?.user?.email ?? "";
}

async function refreshSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    showError(error.message);
    setSignedIn(null);
    return;
  }

  setSignedIn(data.session);
}

loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  showError("");

  const form = new FormData(loginForm);
  const email = String(form.get("email") || "").trim();
  const password = String(form.get("password") || "");

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    showError(error.message);
    return;
  }

  loginForm.reset();
  await refreshSession();
});

signOutBtn?.addEventListener("click", async () => {
  await supabase.auth.signOut();
  setSignedIn(null);
});

supabase.auth.onAuthStateChange(() => {
  refreshSession();
});

refreshSession();
