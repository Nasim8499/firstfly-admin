/**
 * gate.tsx — the animated cold-start intro, the splash, and the auth gate.
 * Shown before the workspace: first open gets the full cinematic intro,
 * returning users get a fast splash while the session is restored.
 */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, Eye, EyeOff, Globe2, Lock, Mail, Plane, ShieldCheck, Sparkles, User } from "lucide-react";
import { api, auth, signIn, signUp, useAuth } from "./live";
import { Wordmark } from "./Wordmark";
import { haptic } from "./ui";

/* ---------------------------------------------------------------- splash */
export function Splash({ intro = false }: { intro?: boolean }) {
  return (
    <div className={`splash ${intro ? "intro" : ""}`}>
      <div className="splashGlow a" />
      <div className="splashGlow b" />
      <div className="splashGrain" />
      <div className="splashCore">
        <motion.div
          className="splashMark"
          initial={{ scale: 0.4, opacity: 0, rotate: -12 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 16, delay: 0.15 }}
        >
          <motion.span
            className="splashRing"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: [0.6, 1.5, 1.9], opacity: [0.55, 0.2, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
          />
          <Plane size={34} strokeWidth={2.1} />
        </motion.div>
        {intro && (
          <motion.div
            className="splashPlane"
            initial={{ x: "-42%", y: 18, opacity: 0 }}
            animate={{ x: "42%", y: -14, opacity: [0, 1, 1, 0] }}
            transition={{ duration: 3.1, delay: 0.45, ease: "easeInOut" }}
          >
            <Plane size={18} />
          </motion.div>
        )}
        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.32, duration: 0.5 }}
        >
          <Wordmark size={34} tone="light" />
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          Visa Agency Workspace
        </motion.p>
        <motion.div className="splashBar" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
          <motion.i
            initial={{ width: "6%" }}
            animate={{ width: "100%" }}
            transition={{ duration: intro ? 2.4 : 1.1, ease: "easeInOut" }}
          />
        </motion.div>
        <motion.small initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}>
          {intro ? "Preparing your workspace" : "Restoring session"}
        </motion.small>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ auth */
type Mode = "signin" | "signup";

export function AuthScreen({ onIntroDone }: { onIntroDone?: () => void }) {
  const session = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [invite, setInvite] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    api
      .status()
      .then((s) => {
        setNeedsSetup(s.needsSetup);
        if (s.needsSetup) setMode("signup");
      })
      .catch(() => setNeedsSetup(false));
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      onIntroDone?.();
    }
  }, [onIntroDone]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    haptic();
    try {
      if (mode === "signin") await signIn(email, password);
      else await signUp(name, email, password, invite || undefined);
    } catch (err) {
      setError((err as Error).message);
      haptic();
    } finally {
      setBusy(false);
    }
  }

  async function demo() {
    setBusy(true);
    setError(null);
    try {
      await signIn("nasim@firstfly.int", "firstfly2026");
    } catch {
      try {
        await signUp("Nasim Siddiki", "nasim@firstfly.int", "firstfly2026");
      } catch (err) {
        setError((err as Error).message);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="authWrap">
      <div className="authGlow a" />
      <div className="authGlow b" />
      <motion.div
        className="authCard"
        initial={{ opacity: 0, y: 26, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 190, damping: 22 }}
      >
        <div className="authBrand">
          <span className="brandmark lg">
            <Plane size={18} />
          </span>
          <div>
            <b>
              <Wordmark size={34} tone="light" />
            </b>
            <small>VisaMOTion</small>
          </div>
        </div>

        <h2>{needsSetup ? "Create the workspace owner" : mode === "signin" ? "Welcome back" : "Create your account"}</h2>
        <p className="authSub">
          {needsSetup
            ? "This is a fresh install. The first account becomes the agency admin."
            : mode === "signin"
              ? "Sign in to your agency workspace. Every device stays in sync."
              : "Join the workspace — your admin can change your role later."}
        </p>

        {!needsSetup && (
          <div className="authTabs">
            <button className={mode === "signin" ? "on" : ""} onClick={() => { setMode("signin"); setError(null); }} type="button">
              Sign in
            </button>
            <button className={mode === "signup" ? "on" : ""} onClick={() => { setMode("signup"); setError(null); }} type="button">
              Sign up
            </button>
          </div>
        )}

        <form onSubmit={submit} className="authForm">
          {mode === "signup" && (
            <label className="authField">
              <User size={17} />
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                autoComplete="name"
                required
              />
            </label>
          )}
          <label className="authField">
            <Mail size={17} />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@agency.com"
              type="email"
              autoComplete="email"
              required
            />
          </label>
          <label className="authField">
            <Lock size={17} />
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              type={show ? "text" : "password"}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              required
            />
            <button type="button" className="eye" onClick={() => setShow((s) => !s)} aria-label="Toggle password">
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </label>
          {mode === "signup" && !needsSetup && (
            <label className="authField">
              <ShieldCheck size={17} />
              <input value={invite} onChange={(e) => setInvite(e.target.value)} placeholder="Invite code (optional)" />
            </label>
          )}

          <AnimatePresence>
            {error && (
              <motion.div
                className="authError"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <button className="authBtn" type="submit" disabled={busy}>
            {busy ? <span className="spin" /> : mode === "signin" ? "Sign in" : "Create account"}
            {!busy && <ArrowRight size={18} />}
          </button>
        </form>

        <button className="demoBtn" onClick={demo} disabled={busy} type="button">
          <Sparkles size={15} /> Explore with the demo agency
        </button>

        <div className="authFoot">
          <span>
            <ShieldCheck size={13} /> Passwords hashed with scrypt
          </span>
          <span>
            <Globe2 size={13} /> Works on iOS, Android &amp; desktop
          </span>
        </div>
      </motion.div>

      <div className="authAside">
        <h3>One workspace for the whole agency</h3>
        <ul>
          {[
            "Live inbox, CRM and documents synced across every device",
            "Role-based access — admin, agent and read-only viewer",
            "Consultations, invoices and case timelines",
            "Installable PWA that works offline",
          ].map((t) => (
            <li key={t}>
              <Check size={15} /> {t}
            </li>
          ))}
        </ul>
        <p className="authAsideNote">
          {auth.online ? "API connected" : "API unreachable — check the server"} · {auth.presence.length || 0} online
        </p>
      </div>
    </div>
  );
}
