"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { getSession, signIn } from "next-auth/react";

export default function AuthPopup({ onClose, onSuccess }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  const [mode, setMode] = useState("login");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [error, setError] = useState("");
  const submittingRef = useRef(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const updateForm = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const switchMode = (next) => {
    setMode(next);
    setError("");
    setSuccessMsg("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setLoading(true);
    setError("");
    setSuccessMsg("");

    try {
      const result = await signIn("credentials", {
        email: form.email.trim(),
        password: form.password,
        redirect: false,
      });

      if (!result?.ok || result.error) {
        setError("Invalid email or password.");
        return;
      }

      const updated = await getSession();

      if (!updated?.user) {
        setError("Login completed but account details could not be loaded.");
        return;
      }

      onSuccess();
    } catch {
      setError("Unable to login. Please try again.");
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setLoading(true);
    setError("");
    setSuccessMsg("");

    try {
      if (!form.name.trim() || !form.email.trim() || !form.password || !form.confirmPassword) {
        setError("All fields are required.");
        return;
      }

      if (form.password !== form.confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          confirmPassword: form.confirmPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || "Unable to create account.");
        return;
      }

      /* Registration successful — switch to login and show success banner */
      setForm((prev) => ({ ...prev, password: "", confirmPassword: "" }));
      setMode("login");
      setSuccessMsg("Account created! Please login to continue.");
    } catch {
      setError("Unable to create account. Please try again.");
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  /* Close on backdrop click */
  const handleBackdropClick = (e) => {
    if (!loading && e.target === e.currentTarget) onClose();
  };

  return (
    <>
      {/* ---- Styles (scoped via unique class) ---- */}
      <style>{`
        .cl-auth-backdrop {
          width:100%; height:100dvh; max-width:none; max-height:none;
          padding:0; margin:0; border:0; overflow:hidden; color:var(--ink);
          position: fixed;
          inset: 0;
          z-index: 9999;
          background: rgba(3, 10, 27, 0.64);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          display: flex;
          align-items: flex-end;
          justify-content: center;
          animation: clAuthFadeIn 0.18s ease;
        }
        .cl-auth-backdrop:not([open]) {display:none}
        .cl-auth-backdrop::backdrop {background:transparent}
        .cl-auth-sheet button[aria-pressed=true] {background:var(--brand);color:var(--on-brand)}
        .cl-auth-sheet input {font-size:16px!important}
        @keyframes clAuthFadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        .cl-auth-sheet {
          width: 100%;
          max-height: 90dvh;
          overflow-y: auto;
          overscroll-behavior: contain;
          background: var(--paper);
          border-top: 1px solid var(--line);
          border-radius: 24px 24px 0 0;
          padding: 24px 20px calc(24px + env(safe-area-inset-bottom));
          animation: clAuthSlideUp 0.22s cubic-bezier(0.32,0.72,0,1);
          box-shadow: 0 -16px 64px rgba(0,0,0,0.6);
        }
        @keyframes clAuthSlideUp {
          from { transform: translateY(100%); }
          to   { transform: translateY(0); }
        }
        @media (min-width: 1024px) {
          .cl-auth-backdrop {
            align-items: center;
          }
          .cl-auth-sheet {
            width: 100%;
            max-width: 420px;
            max-height: 92dvh;
            border-radius: 24px;
            border: 1px solid var(--line);
            padding: 32px;
            animation: clAuthScaleIn 0.2s cubic-bezier(0.32,0.72,0,1);
            box-shadow: 0 24px 80px rgba(0,0,0,0.7);
          }
          @keyframes clAuthScaleIn {
            from { opacity: 0; transform: scale(0.95) translateY(8px); }
            to   { opacity: 1; transform: scale(1) translateY(0); }
          }
        }
      `}</style>

      {/* ---- Backdrop ---- */}
      <dialog ref={dialog} className="cl-auth-backdrop" aria-label="Cover letter account"
        onCancel={e => { e.preventDefault(); if (!loading) onClose(); }}
        onClick={handleBackdropClick}>
        <div className="cl-auth-sheet">

          {/* Header row */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
            <div>
              <p style={{ fontSize: "10px", fontWeight: 900, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--brand)", marginBottom: "4px" }}>
                Sign in required
              </p>
              <p style={{ fontSize: "18px", fontWeight: 900, color: "var(--ink)", letterSpacing: "-0.03em", lineHeight: 1.2 }}>
                {mode === "login" ? "Log in to download your letter" : "Create an account"}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose} disabled={loading}
              aria-label="Close"
              style={{
                flexShrink: 0,
                width: 36,
                height: 36,
                borderRadius: "50%",
                border: "1px solid var(--line)",
                background: "var(--field)",
                color: "var(--ink)",
                fontSize: 18,
                lineHeight: 1,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginLeft: 12,
              }}
            >
              ×
            </button>
          </div>

       {/* LOGIN / SIGN UP SWITCHER */}

<div
  className="
    mb-5 grid grid-cols-2
    rounded-xl border border-border
    bg-background-soft p-1
  "
>
  {["login", "register"].map((tab) => {
    const active = mode === tab;

    return (
      <button
        key={tab} disabled={loading}
        type="button"
        onClick={() => switchMode(tab)}
        aria-pressed={active}
        className={`
          flex min-h-11 items-center justify-center
          rounded-lg px-5 py-3
          text-[13px] font-semibold
          transition-all duration-300
          focus-visible:outline-2
          focus-visible:outline-offset-2
          focus-visible:outline-accent

          ${
            active
              ? `
                bg-accent
                text-[#07183F]
                shadow-sm
              `
              : `
                bg-transparent
                text-text-primary
                hover:bg-surface
                hover:text-accent
              `
          }
        `}
      >
        {tab === "login" ? "Log In" : "Sign Up"}
      </button>
    );
  })}
</div>

          {/* Success banner (after registration) */}
          {successMsg && (
            <div style={{
              marginBottom: 16,
              padding: "12px 16px",
              borderRadius: 14,
              border: "1px solid rgba(52,211,153,0.25)",
              background: "rgba(5,150,105,0.12)",
              fontSize: 13,
              color: "#6ee7b7",
              fontWeight: 600,
            }}>
              {successMsg}
            </div>
          )}

          {/* Form */}
          <form
            onSubmit={mode === "login" ? handleLogin : handleRegister}
            style={{ display: "flex", flexDirection: "column", gap: 14 }}
          >
            {mode === "register" && (
              <div>
                <label style={{ display: "block", fontSize: 10, fontWeight: 900, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--ink)", marginBottom: 8 }}>
                  Full Name
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => updateForm("name", e.target.value)}
                  placeholder="Enter your full name"
                  required
                  style={{
                    width: "100%",
                    borderRadius: 14,
                    border: "1px solid var(--line)",
                    background: "var(--field)",
                    padding: "14px 16px",
                    fontSize: 14,
                    color: "var(--ink)",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
              </div>
            )}

            <div>
              <label style={{ display: "block", fontSize: 10, fontWeight: 900, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--ink)", marginBottom: 8 }}>
                Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateForm("email", e.target.value)}
                placeholder="Enter your email"
                required
                style={{
                  width: "100%",
                  borderRadius: 14,
                  border: "1px solid var(--line)",
                  background: "var(--field)",
                  padding: "14px 16px",
                  fontSize: 14,
                  color: "var(--ink)",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 10, fontWeight: 900, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--ink)", marginBottom: 8 }}>
                Password
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => updateForm("password", e.target.value)}
                placeholder="Enter password"
                required
                style={{
                  width: "100%",
                  borderRadius: 14,
                  border: "1px solid var(--line)",
                  background: "var(--field)",
                  padding: "14px 16px",
                  fontSize: 14,
                  color: "var(--ink)",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>

            {mode === "register" && (
              <div>
                <label style={{ display: "block", fontSize: 10, fontWeight: 900, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--ink)", marginBottom: 8 }}>
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={form.confirmPassword}
                  onChange={(e) => updateForm("confirmPassword", e.target.value)}
                  placeholder="Confirm password"
                  required
                  style={{
                    width: "100%",
                    borderRadius: 14,
                    border: "1px solid var(--line)",
                    background: "var(--field)",
                    padding: "14px 16px",
                    fontSize: 14,
                    color: "var(--ink)",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
              </div>
            )}

            {/* Error message */}
            {error && (
              <div style={{
                padding: "12px 16px",
                borderRadius: 14,
                border: "1px solid rgba(248,113,113,0.25)",
                background: "rgba(239,68,68,0.10)",
                fontSize: 13,
                color: "var(--cl-error)",
                fontWeight: 600,
              }}>
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                borderRadius: 999,
                background: loading ? "rgba(22,212,207,0.60)" : "var(--brand)",
                color: "var(--on-brand)",
                fontSize: 11,
                fontWeight: 900,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                padding: "16px 24px",
                border: "none",
                cursor: loading ? "not-allowed" : "pointer",
                transition: "background 0.15s",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                marginTop: 4,
              }}
            >
              {loading && (
                <span style={{
                  width: 14,
                  height: 14,
                  borderRadius: "50%",
                  border: "2px solid rgba(0,0,0,0.25)",
                  borderTopColor: "#000",
                  display: "inline-block",
                  animation: "clAuthSpin 0.7s linear infinite",
                }} />
              )}
              <style>{`@keyframes clAuthSpin { to { transform: rotate(360deg); } }`}</style>
              {loading
                ? "Please wait..."
                : mode === "login"
                  ? "Login & Continue"
                  : "Create Account"}
            </button>
          </form>

          {/* Switch mode link */}
          <p style={{ marginTop: 16, textAlign: "center", fontSize: 12, color: "var(--ink)" }}>
            {mode === "login" ? "Don't have an account? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => switchMode(mode === "login" ? "register" : "login")}
              style={{ background: "none", border: "none", cursor: "pointer", color: "var(--brand)", fontWeight: 700, fontSize: 12, padding: 0 }}
            >
              {mode === "login" ? "Sign up" : "Login"}
            </button>
          </p>

        </div>
      </dialog>
    </>
  );
}
