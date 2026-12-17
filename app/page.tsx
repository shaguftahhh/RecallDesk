"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import MemoryEngine from "./components/MemoryEngine";
import MemoryStory from "./components/MemoryStory";

export default function LoginPage() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError(false);
    setBusy(true);
    try {
      const auth = getSupabase().auth;
      const result = mode === "signup"
        ? await auth.signUp({ email, password })
        : await auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (mode === "signup" && !result.data.session) {
        setMessage("Check your inbox to confirm your email, then sign in.");
        return;
      }
      router.replace("/dashboard");
    } catch (cause) {
      setError(true);
      setMessage(cause instanceof Error ? cause.message : "We couldn't complete sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-art" aria-label="RecallDesk customer intelligence">
        <div className="auth-brand"><span className="brand-symbol"><Sparkles size={17}/></span><span>recall<span className="brand-light">desk</span></span><span className="brand-beta">CUSTOMER INTELLIGENCE</span></div>
        <div className="art-copy">
          <div className="overline"><i/> CUSTOMER CONTEXT, CONNECTED</div>
          <h1>Support that<br/>starts <em>one step ahead.</em></h1>
          <p>Bring the history into the moment. Give every reply a better place to begin.</p>
        </div>
        <MemoryEngine variant="showcase"/>
        <div className="art-foot"><span>RECALLDESK / CUSTOMER SUPPORT SYSTEMS</span><a href="#memory-story">SCROLL TO FOLLOW CONTEXT <span>↓</span></a></div>
      </section>

      <section className="auth-main">
        <div className="auth-mobile-brand"><span className="brand-symbol"><Sparkles size={17}/></span> recalldesk</div>
        <motion.div className="auth-card" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 0.3, ease: "easeOut" }}>
          <div className="auth-kicker">RECALLDESK WORKSPACE</div>
          <h2>{mode === "login" ? "Welcome back." : "Make context count."}</h2>
          <p className="auth-sub">{mode === "login" ? "Sign in to continue supporting customers with their history in view." : "Create an account to build lasting customer context."}</p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={mode} initial={reduce ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -3 }} transition={{ duration: reduce ? 0 : 0.15 }}>
              <form onSubmit={submit} className="auth-form">
                <label>Email address<span className="input-shell"><Mail size={16}/><input type="email" required autoComplete="email" placeholder="you@company.com" value={email} onChange={(event) => setEmail(event.target.value)}/></span></label>
                <label>Password<span className="input-shell"><LockKeyhole size={16}/><input type={show ? "text" : "password"} required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="At least 8 characters" value={password} onChange={(event) => setPassword(event.target.value)}/><button className="show-pass" type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={16}/> : <Eye size={16}/>}</button></span></label>
                {mode === "login" && <div className="auth-options"><label className="remember"><input type="checkbox"/> Keep me signed in</label><button type="button" className="text-link" onClick={() => setMessage("Use your Supabase project’s password reset email flow to recover access.")}>Forgot password?</button></div>}
                <button className="auth-submit" disabled={busy}>{busy ? <span className="spinner"/> : mode === "login" ? "Sign in to RecallDesk" : "Create your account"}<ArrowRight size={16}/></button>
              </form>
            </motion.div>
          </AnimatePresence>
          {message && <div className={`auth-message ${error ? "is-error" : "is-success"}`} role="status">{message}</div>}
          <Link className="auth-demo-entry" href="/demo">
            <span><b>Explore the demo</b><small>No signup required · synthetic workspace</small></span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
          <div className="auth-switch">{mode === "login" ? "New to RecallDesk?" : "Already have an account?"}<button onClick={() => { setMode(mode === "login" ? "signup" : "login"); setMessage(""); }}>{mode === "login" ? "Create an account" : "Sign in"}</button></div>
          <div className="auth-security"><ShieldCheck size={14}/> Your account is protected by Supabase authentication.</div>
        </motion.div>
        <div className="auth-footer"><span>© 2026 RecallDesk</span><span>PRIVATE CUSTOMER CONTEXT</span></div>
      </section>
      <MemoryStory/>
    </main>
  );
}
