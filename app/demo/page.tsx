"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Activity, ArrowLeft, ArrowRight, ArrowUpRight, BarChart3, ChevronDown,
  CircleHelp, Command, Database, Gauge, Layers3, LifeBuoy,
  MessageSquareText, MoreHorizontal, Search, ShieldCheck, Sparkles, Users, X,
} from "lucide-react";

type Section = "overview" | "conversations" | "customers" | "memory" | "analytics" | "settings";
type DemoMemory = { text: string; type?: string };
type Comparison = { memories: DemoMemory[]; genericResponse: string; memoryEnhancedResponse: string };

const NAV: { id: Section; label: string; icon: typeof Gauge }[] = [
  { id: "overview", label: "Overview", icon: Gauge },
  { id: "conversations", label: "Conversations", icon: MessageSquareText },
  { id: "customers", label: "Customers", icon: Users },
  { id: "memory", label: "Memory center", icon: Layers3 },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "settings", label: "Demo settings", icon: Command },
];

const CUSTOMERS = [
  { id: "maya", name: "Maya Rao", initials: "MR", company: "Northstar Studio", email: "maya.rao@example.test", status: "Follow-up due", tone: "cyan", last: "Replacement delivery window", conversations: 2 },
  { id: "elena", name: "Elena Park", initials: "EP", company: "Fieldwork Supply", email: "elena.park@example.test", status: "Resolved", tone: "blue", last: "Invoice address correction", conversations: 4 },
  { id: "noah", name: "Noah Bennett", initials: "NB", company: "Papertrail Co.", email: "noah.bennett@example.test", status: "Open", tone: "indigo", last: "Workspace access", conversations: 1 },
];

const THREADS = [
  { id: "maya-followup", customerId: "maya", subject: "Replacement delivery window", preview: "Can you tell me where my replacement is?", time: "10:42 AM", status: "Needs reply", initials: "MR", color: "cyan", messages: [
    { sender: "Maya Rao", time: "Yesterday · 4:18 PM", text: "The Nimbus machine is leaking from the base. I can send a video if that helps." },
    { sender: "RecallDesk Support", time: "Yesterday · 4:26 PM", text: "Thanks for confirming, Maya. We’ve arranged a replacement unit. I’ll follow up when we have a confirmed carrier update." },
    { sender: "Maya Rao", time: "Today · 10:42 AM", text: "Can you tell me where my replacement is? I have a limited window on Saturday morning to receive it." },
  ] },
  { id: "elena-invoice", customerId: "elena", subject: "Invoice address correction", preview: "The updated invoice looks right now.", time: "9:15 AM", status: "Resolved", initials: "EP", color: "blue", messages: [
    { sender: "Elena Park", time: "Yesterday · 2:04 PM", text: "Could you update the billing address on invoice 1048?" },
    { sender: "RecallDesk Support", time: "Yesterday · 2:19 PM", text: "Done. I’ve updated the billing address and sent a revised copy." },
    { sender: "Elena Park", time: "Today · 9:15 AM", text: "The updated invoice looks right now. Thanks." },
  ] },
  { id: "noah-access", customerId: "noah", subject: "Workspace access", preview: "I still can’t invite my colleague.", time: "Yesterday", status: "Open", initials: "NB", color: "indigo", messages: [
    { sender: "Noah Bennett", time: "Yesterday · 11:06 AM", text: "I still can’t invite my colleague to the workspace." },
    { sender: "RecallDesk Support", time: "Yesterday · 11:21 AM", text: "I can help check that. What role should the new teammate have?" },
  ] },
];

const TOUR = [
  { title: "A support workspace with context", text: "This is a fictional, read-only environment. The lists and analytics are clearly marked as demo data." },
  { title: "Conversations continue", text: "Maya’s follow-up is a separate conversation. RecallDesk checks Hindsight before drafting a response." },
  { title: "Memory is the difference", text: "Compare two live Hindsight responses. One has no customer history; the other uses memories retrieved from the dedicated demo bank." },
];

export default function DemoPage() {
  const reduce = useReducedMotion();
  const [section, setSection] = useState<Section>("overview");
  const [activeThread, setActiveThread] = useState(THREADS[0].id);
  const [activeCustomer, setActiveCustomer] = useState(CUSTOMERS[0].id);
  const [search, setSearch] = useState("");
  const [memories, setMemories] = useState<DemoMemory[]>([]);
  const [memoryStatus, setMemoryStatus] = useState<"loading" | "ready" | "empty" | "error">("loading");
  const [comparison, setComparison] = useState<Comparison | null>(null);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState("");
  const [tourStep, setTourStep] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/demo", { cache: "no-store" })
      .then(async (result) => {
        const payload = await result.json();
        if (!result.ok) throw new Error(payload.error || "Memory service unavailable");
        return payload as { memories?: DemoMemory[] };
      })
      .then((payload) => {
        if (!mounted) return;
        setMemories(payload.memories ?? []);
        setMemoryStatus(payload.memories?.length ? "ready" : "empty");
      })
      .catch(() => { if (mounted) setMemoryStatus("error"); });
    return () => { mounted = false; };
  }, []);

  const selectedThread = THREADS.find((item) => item.id === activeThread) ?? THREADS[0];
  const selectedCustomer = CUSTOMERS.find((item) => item.id === activeCustomer) ?? CUSTOMERS[0];
  const filteredCustomers = useMemo(
    () => CUSTOMERS.filter((customer) => `${customer.name} ${customer.company} ${customer.email}`.toLowerCase().includes(search.toLowerCase())),
    [search],
  );

  async function runMayaScenario() {
    setWorking(true);
    setNotice("");
    try {
      const result = await fetch("/api/demo", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "maya-follow-up" }),
      });
      const payload = await result.json();
      if (!result.ok) throw new Error(payload.error || "The live memory comparison is unavailable.");
      setComparison(payload as Comparison);
      setMemories(payload.memories ?? []);
      setMemoryStatus("ready");
      setActiveThread("maya-followup");
      setSection("conversations");
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "Hindsight is unavailable. No memory was invented.");
    } finally { setWorking(false); }
  }

  const transition = reduce ? { duration: 0 } : { duration: 0.18, ease: "easeOut" as const };

  return (
    <main className="demo-shell">
      <aside className="demo-sidebar">
        <Link className="demo-brand" href="/" aria-label="RecallDesk sign in"><span className="demo-brand-mark"><Sparkles size={17}/></span><b>recall<span>desk</span></b><small>DEMO</small></Link>
        <button className="demo-workspace-switch" onClick={() => setSection("overview")}><span className="demo-workspace-mark">N</span><span><b>Northstar Support</b><small>Judge workspace</small></span><ChevronDown size={14}/></button>
        <div className="demo-nav-label">WORKSPACE</div>
        <nav className="demo-nav" aria-label="Demo workspace">
          {NAV.map(({ id, label, icon: Icon }) => <button key={id} className={section === id ? "active" : ""} onClick={() => setSection(id)}><Icon size={16}/><span>{label}</span>{id === "conversations" && <i>3</i>}</button>)}
        </nav>
        <div className="demo-sidebar-bottom"><div className="demo-scope-note"><ShieldCheck size={15}/><span><b>Isolated demo</b><small>No personal records</small></span></div><Link href="/" className="demo-exit"><ArrowLeft size={15}/> Back to sign in</Link></div>
      </aside>

      <section className="demo-main">
        <header className="demo-topbar"><div className="demo-breadcrumb"><span>Northstar Support</span><i>/</i><b>{NAV.find((item) => item.id === section)?.label}</b></div><div className="demo-top-actions"><span className="demo-data-pill"><i/> SYNTHETIC DATA</span><button className="demo-help" onClick={() => setTourStep(0)}><CircleHelp size={15}/> Guided demo</button><Link className="demo-signin" href="/">Sign in <ArrowUpRight size={14}/></Link></div></header>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={section} className="demo-content" initial={reduce ? false : { opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -4 }} transition={transition}>
            {section === "overview" && <>
              <div className="demo-overview-hero">
                <div className="demo-hero-copy"><div className="demo-eyebrow"><span className="demo-live-dot"/> CUSTOMER INTELLIGENCE / LIVE SCENARIO</div><h1>Context makes<br/><em>the next reply better.</em></h1><p>See one customer story travel from conversation to persistent memory — then return when it matters.</p><button className="demo-primary" onClick={runMayaScenario} disabled={working}>{working ? <span className="demo-spinner"/> : <Sparkles size={15}/>} Run Maya’s next conversation <ArrowRight size={15}/></button></div>
                <div className="demo-engine" aria-label="Illustration of a customer conversation being connected to long-term memory"><div className="demo-engine-orbit orbit-a"/><div className="demo-engine-orbit orbit-b"/><svg className="demo-engine-lines" viewBox="0 0 430 245" aria-hidden="true"><path d="M74 73 C145 73 134 124 215 124 S294 64 360 64M74 175 C140 175 155 126 215 126 S286 181 360 181"/><path d="M215 124 C240 68 285 68 360 64M215 126 C240 186 286 181 360 181"/></svg><div className="engine-node node-chat"><MessageSquareText size={17}/><span><b>Conversation</b><small>Issue confirmed</small></span></div><div className="engine-node node-memory"><Database size={17}/><span><b>Hindsight</b><small>Persistent context</small></span></div><div className="engine-node node-response"><Sparkles size={17}/><span><b>Next reply</b><small>Context restored</small></span></div><div className="engine-core"><span>RD</span><i/></div><div className="engine-data-label">MEMORY ENGINE <b>01—03</b></div></div>
              </div>

              <div className="demo-section-head"><div><div className="demo-eyebrow">WORKSPACE SIGNAL</div><h2>Today at a glance</h2></div><span className="demo-muted">Illustrative activity · fictional records</span></div>
              <div className="demo-metric-line"><div><span>Open conversations</span><b>03</b><small>1 awaiting response</small></div><div><span>Resolved this week</span><b>12</b><small>Across fictional accounts</small></div><div><span>Customer context</span><b>{String(memories.length).padStart(2, "0")} <i>memories</i></b><small>Actually returned by Hindsight</small></div><div><span>Median first reply</span><b>4<span>m</span> 18<span>s</span></b><small>Demo scenario metric</small></div></div>

              <div className="demo-overview-grid"><section className="demo-panel demo-recent"><div className="demo-panel-head"><div><div className="demo-eyebrow">INBOX / RECENT</div><h3>Conversations in motion</h3></div><button onClick={() => setSection("conversations")}>Open inbox <ArrowRight size={14}/></button></div>{THREADS.map((thread) => <button className="demo-recent-row" key={thread.id} onClick={() => { setActiveThread(thread.id); setSection("conversations"); }}><span className={`demo-avatar ${thread.color}`}>{thread.initials}</span><span className="recent-main"><b>{CUSTOMERS.find((customer) => customer.id === thread.customerId)?.name}</b><small>{thread.subject}</small></span><span className="recent-status">{thread.status}</span><time>{thread.time}</time></button>)}</section>
                <section className="demo-panel demo-activity"><div className="demo-panel-head"><div><div className="demo-eyebrow">CUSTOMER CONTEXT</div><h3>Memory activity</h3></div><Activity size={16}/></div><div className="demo-activity-chart"><div className="activity-labels"><span>14</span><span>10</span><span>5</span><span>0</span></div><div className="activity-plot"><div className="activity-grid-lines"><i/><i/><i/><i/></div><svg viewBox="0 0 420 132" preserveAspectRatio="none" aria-label="Fictional memory activity trend"><defs><linearGradient id="demoArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#69d6da" stopOpacity=".25"/><stop offset="1" stopColor="#69d6da" stopOpacity="0"/></linearGradient></defs><path d="M0 108 C34 101 38 84 72 88 S114 103 145 78 S191 82 218 54 S260 77 292 45 S341 58 373 28 S397 41 420 14 V132 H0Z" fill="url(#demoArea)"/><path d="M0 108 C34 101 38 84 72 88 S114 103 145 78 S191 82 218 54 S260 77 292 45 S341 58 373 28 S397 41 420 14" fill="none" stroke="#7dd9dc" strokeWidth="2" vectorEffect="non-scaling-stroke"/><circle cx="373" cy="28" r="4" fill="#c9fbf5"/></svg><div className="activity-days"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span><span>SUN</span></div></div></div><div className="demo-activity-foot"><span><i/> Memories retained</span><b>+18% <small>vs prior week</small></b></div></section></div>
            </>}

            {section === "conversations" && <section className="demo-inbox-page"><div className="demo-page-title"><div><div className="demo-eyebrow">SUPPORT / INBOX</div><h1>Conversations</h1><p>Three fictional customer threads, one continuing with long-term context.</p></div><button className="demo-outline" onClick={runMayaScenario} disabled={working}><Sparkles size={15}/>{working ? "Retrieving context…" : "Run Maya follow-up"}</button></div>
              <div className="demo-inbox"><div className="demo-thread-list"><div className="demo-thread-tools"><button className="selected">All <span>3</span></button><button onClick={() => setNotice("Showing all fictional conversations in this demo.")}>Open</button><button onClick={() => setNotice("Showing the fictional resolved conversation.")}>Resolved</button></div>{THREADS.map((thread) => <button key={thread.id} onClick={() => setActiveThread(thread.id)} className={`demo-thread-item ${activeThread === thread.id ? "selected" : ""}`}><span className={`demo-avatar ${thread.color}`}>{thread.initials}</span><span className="thread-item-content"><b>{CUSTOMERS.find((customer) => customer.id === thread.customerId)?.name}</b><small>{thread.subject}</small><small className="thread-preview">{thread.preview}</small></span><time>{thread.time}</time></button>)}</div><div className="demo-thread-view"><div className="demo-thread-head"><div><span className={`demo-avatar ${selectedThread.color}`}>{selectedThread.initials}</span><span><b>{CUSTOMERS.find((customer) => customer.id === selectedThread.customerId)?.name}</b><small>{selectedThread.subject}</small></span></div><span className="demo-readonly"><ShieldCheck size={13}/> Read-only demo</span><button onClick={() => setSection("customers")} aria-label="Open customer profile"><MoreHorizontal size={17}/></button></div><div className="demo-thread-context"><Sparkles size={14}/><span><b>Hindsight context</b><small>{selectedThread.customerId === "maya" ? "Run the follow-up to retrieve Maya’s actual persistent memory." : "No long-term memory is attached to this fictional thread."}</small></span><button onClick={() => setSection("memory")}>Inspect <ArrowUpRight size={12}/></button></div><div className="demo-messages">{selectedThread.messages.map((message, index) => <div key={`${message.sender}-${index}`} className={`demo-message ${message.sender === "RecallDesk Support" ? "agent" : "customer"}`}><small>{message.sender}<time>{message.time}</time></small><p>{message.text}</p></div>)}{comparison && selectedThread.customerId === "maya" && <div className="demo-compare"><div className="compare-head"><span><Sparkles size={14}/> MEMORY COMPARISON</span><button onClick={() => setComparison(null)} aria-label="Dismiss comparison"><X size={14}/></button></div><div className="compare-columns"><div><small>WITHOUT HISTORY</small><p>{comparison.genericResponse}</p></div><div><small><i/> WITH HINDSIGHT MEMORY</small><p>{comparison.memoryEnhancedResponse}</p></div></div><button className="compare-inspect" onClick={() => setSection("memory")}>Inspect retrieved records <ArrowRight size={13}/></button></div>}</div><div className="demo-composer"><div><span>This public scenario is read-only.</span><button onClick={runMayaScenario} disabled={working}>{working ? "Retrieving…" : "Run the live Maya comparison"}<ArrowRight size={13}/></button></div></div></div><aside className="demo-customer-rail"><div className="demo-eyebrow">CUSTOMER</div><span className={`demo-avatar large ${selectedThread.color}`}>{selectedThread.initials}</span><h3>{CUSTOMERS.find((customer) => customer.id === selectedThread.customerId)?.name}</h3><p>{CUSTOMERS.find((customer) => customer.id === selectedThread.customerId)?.company}</p><div className="rail-divider"/><div className="rail-label">CONVERSATION STATUS</div><span className="rail-value"><i/> {selectedThread.status}</span><div className="rail-divider"/><div className="rail-label">CUSTOMER HISTORY</div><b>{CUSTOMERS.find((customer) => customer.id === selectedThread.customerId)?.conversations} conversations</b><button className="rail-link" onClick={() => { setActiveCustomer(selectedThread.customerId); setSection("customers"); }}>Open profile <ArrowRight size={13}/></button></aside></div>
            </section>}

            {section === "customers" && <section className="demo-customers-page"><div className="demo-page-title"><div><div className="demo-eyebrow">CUSTOMER DIRECTORY</div><h1>People behind the tickets.</h1><p>Fictional profiles with their support history in view.</p></div><span className="demo-total">03 <small>DEMO CUSTOMERS</small></span></div><div className="demo-customers-layout"><div className="demo-customer-table"><div className="customer-table-toolbar"><label><Search size={15}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, company, email"/></label><button onClick={() => setSearch("")}>Clear</button></div><div className="customer-table-head"><span>CUSTOMER</span><span>LAST CONVERSATION</span><span>STATUS</span></div>{filteredCustomers.length ? filteredCustomers.map((customer) => <button className={`customer-table-row ${activeCustomer === customer.id ? "selected" : ""}`} key={customer.id} onClick={() => setActiveCustomer(customer.id)}><span><i className={`demo-avatar ${customer.tone}`}>{customer.initials}</i><b>{customer.name}<small>{customer.company}</small></b></span><span>{customer.last}</span><span><i className={`customer-status ${customer.tone}`}/>{customer.status}</span></button>) : <div className="demo-empty"><Search size={19}/><b>No matching customers</b><span>Try another name or clear the search.</span></div>}</div><aside className="demo-profile"><div className="profile-cover"><span className={`demo-avatar large ${selectedCustomer.tone}`}>{selectedCustomer.initials}</span><span className="demo-profile-id">PROFILE / {selectedCustomer.id.toUpperCase()}</span></div><div className="profile-body"><h2>{selectedCustomer.name}</h2><p>{selectedCustomer.company}</p><a href={`mailto:${selectedCustomer.email}`}>{selectedCustomer.email} <ArrowUpRight size={12}/></a><div className="profile-stats"><span><b>{selectedCustomer.conversations}</b><small>CONVERSATIONS</small></span><span><b>{selectedCustomer.status === "Resolved" ? "100%" : "Active"}</b><small>RESOLUTION</small></span></div><div className="demo-eyebrow">RECENT INTERACTIONS</div>{THREADS.filter((thread) => thread.customerId === selectedCustomer.id).map((thread) => <button className="profile-history" key={thread.id} onClick={() => { setActiveThread(thread.id); setSection("conversations"); }}><span className="history-icon"><MessageSquareText size={14}/></span><span><b>{thread.subject}</b><small>{thread.time} · {thread.status}</small></span><ArrowRight size={13}/></button>)}{selectedCustomer.id === "maya" && <button className="profile-memory-link" onClick={() => setSection("memory")}><Database size={14}/> View actual Hindsight memories <ArrowRight size={13}/></button>}</div></aside></div></section>}

            {section === "memory" && <section className="demo-memory-page"><div className="demo-page-title"><div><div className="demo-eyebrow">LONG-TERM CONTEXT / HINDSIGHT</div><h1>Memory, carried forward.</h1><p>Live records retrieved from the isolated demo bank. Nothing here is a chat transcript mock.</p></div><span className={`memory-live-state ${memoryStatus}`}><i/>{memoryStatus === "ready" ? "LIVE HINDSIGHT" : memoryStatus === "loading" ? "RETRIEVING" : memoryStatus === "error" ? "UNAVAILABLE" : "NO MATCHES"}</span></div><div className="memory-page-grid"><section className="memory-records"><div className="memory-records-head"><span><Database size={15}/> Actual retrieved records</span><button onClick={() => { setMemoryStatus("loading"); fetch("/api/demo", { cache: "no-store" }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(); setMemories(data.memories ?? []); setMemoryStatus(data.memories?.length ? "ready" : "empty"); }).catch(() => setMemoryStatus("error")); }}><Activity size={13}/> Refresh</button></div>{memoryStatus === "loading" ? <div className="memory-state"><span className="demo-spinner"/><b>Retrieving Maya’s context from Hindsight</b><small>Server-side call to the dedicated demo bank</small></div> : memoryStatus === "error" ? <div className="memory-state error"><ShieldCheck size={20}/><b>Memory service unavailable</b><small>Check the server’s isolated demo bank configuration. No sample memory is being substituted.</small></div> : memoryStatus === "empty" ? <div className="memory-state"><Database size={20}/><b>No Maya memories were returned</b><small>Seed the dedicated Hindsight demo bank to enable the guided scenario.</small></div> : memories.map((memory, index) => <article className="memory-record" key={`${index}-${memory.text}`}><div className="memory-record-marker"><i/></div><div className="memory-record-body"><div><span>{memory.type || "CUSTOMER CONTEXT"}</span><small>Retrieved from Hindsight</small></div><p>{memory.text}</p><footer><span>Maya Rao</span><span>demo:maya-rao</span></footer></div></article>)}</section><aside className="memory-explainer"><div className="demo-eyebrow">CROSS-CONVERSATION FLOW</div><h2>One customer.<br/>Two separate conversations.</h2><div className="memory-flow"><div><span>01</span><i/><p><b>First conversation</b><small>Issue and delivery preference retained to Hindsight</small></p></div><div><span>02</span><i/><p><b>Follow-up conversation</b><small>Relevant memory retrieved before response</small></p></div><div><span>03</span><i/><p><b>Better-informed reply</b><small>Honest context, no invented shipment status</small></p></div></div><button className="demo-primary" onClick={runMayaScenario} disabled={working}>{working ? "Retrieving…" : "Run Maya’s follow-up"}<ArrowRight size={15}/></button><small className="memory-disclaimer">The result is generated live. If Hindsight is unavailable, this action shows an error rather than a fabricated recall.</small></aside></div>{comparison && <section className="memory-compare-inline"><div className="demo-eyebrow">LIVE RESPONSE COMPARISON</div><div className="compare-columns"><div><small>GENERIC / NO HISTORY</small><p>{comparison.genericResponse}</p></div><div><small>MEMORY-ENHANCED / HINDSIGHT</small><p>{comparison.memoryEnhancedResponse}</p></div></div></section>}</section>}

            {section === "analytics" && <section className="demo-analytics-page"><div className="demo-page-title"><div><div className="demo-eyebrow">OPERATIONS / ANALYTICS</div><h1>Patterns worth acting on.</h1><p>Fictional operational data for the guided demo; Hindsight memory is fetched live.</p></div><button className="demo-period" onClick={() => setNotice("This demo shows the last 7 days of fictional activity.")}>Last 7 days <ChevronDown size={14}/></button></div><div className="analytics-summary"><div><span>RESOLUTION RATE</span><b>86<small>%</small></b><i>↑ 4.2% <em>vs prior week</em></i></div><div><span>FIRST RESPONSE</span><b>4<small>m 18s</small></b><i>↓ 38s <em>vs prior week</em></i></div><div><span>MEMORY RECALL</span><b>72<small>%</small></b><i>↑ 11% <em>vs prior week</em></i></div></div><div className="analytics-charts"><section className="demo-panel"><div className="demo-panel-head"><div><div className="demo-eyebrow">VOLUME / RESOLUTION</div><h3>Conversation throughput</h3></div><span className="chart-legend"><i/> New <i className="resolved"/> Resolved</span></div><div className="throughput-chart">{[{ day: "MON", a: 48, b: 33 },{ day: "TUE", a: 67, b: 47 },{ day: "WED", a: 55, b: 44 },{ day: "THU", a: 80, b: 61 },{ day: "FRI", a: 73, b: 58 },{ day: "SAT", a: 40, b: 31 },{ day: "SUN", a: 51, b: 38 }].map((bar) => <div key={bar.day}><span className="bar-pair"><i style={{ height: `${bar.a}%` }}/><i style={{ height: `${bar.b}%` }}/></span><small>{bar.day}</small></div>)}</div></section><section className="demo-panel insight-panel"><div className="demo-eyebrow">INTELLIGENCE NOTE</div><h3>Context reduces repetition.</h3><p>In this scenario, Maya does not need to restate the product issue or preferred delivery window in her follow-up.</p><button onClick={() => { setSection("memory"); }}>Review the memory trail <ArrowRight size={13}/></button></section></div></section>}

            {section === "settings" && <section className="demo-settings-page"><div className="demo-page-title"><div><div className="demo-eyebrow">DEMO ENVIRONMENT</div><h1>Designed to explore safely.</h1><p>This workspace is separated from customer accounts and production data.</p></div></div><div className="settings-list"><div><span className="settings-icon"><ShieldCheck size={16}/></span><span><b>Data boundary</b><small>Fictional customers and records only. No Supabase customer queries.</small></span><em>ISOLATED</em></div><div><span className="settings-icon"><Database size={16}/></span><span><b>Long-term memory</b><small>Server calls use the dedicated Hindsight demo bank.</small></span><em>{memoryStatus === "ready" ? "CONNECTED" : memoryStatus === "loading" ? "CHECKING" : "CHECK STATUS"}</em><button onClick={() => setSection("memory")}>Inspect</button></div><div><span className="settings-icon"><LifeBuoy size={16}/></span><span><b>Demo controls</b><small>Browsing is read-only. The Maya scenario runs a fixed, controlled comparison.</small></span><em>READ ONLY</em></div><div><span className="settings-icon"><Users size={16}/></span><span><b>Your private workspace</b><small>Return to normal email/password authentication at any time.</small></span><Link href="/">Sign in <ArrowUpRight size={13}/></Link></div></div><div className="demo-settings-foot">This demo does not create an account, store visitor input, or modify customer data.</div></section>}
          </motion.div>
        </AnimatePresence>

        {notice && <div className="demo-toast" role="status"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss message"><X size={14}/></button></div>}
        <footer className="demo-footer"><span><i/> Isolated public workspace</span><span>ALL RECORDS SHOWN ARE FICTIONAL</span><span><Link href="/">RecallDesk sign in <ArrowUpRight size={12}/></Link></span></footer>
      </section>

      <AnimatePresence>{tourStep !== null && <motion.div className="demo-tour-backdrop" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={transition} onMouseDown={(event) => { if (event.target === event.currentTarget) setTourStep(null); }}><motion.section className="demo-tour" initial={reduce ? false : { opacity: 0, y: 10, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduce ? undefined : { opacity: 0, y: 6 }} transition={transition} role="dialog" aria-modal="true" aria-label="Guided demo"><div className="tour-top"><span><Sparkles size={15}/> GUIDED DEMO</span><button onClick={() => setTourStep(null)} aria-label="Close guided demo"><X size={16}/></button></div><div className="tour-progress">{TOUR.map((_, index) => <i key={index} className={index <= tourStep ? "active" : ""}/>)}</div><small>STEP 0{tourStep + 1} / 03</small><h2>{TOUR[tourStep].title}</h2><p>{TOUR[tourStep].text}</p><div className="tour-actions"><button onClick={() => tourStep === 0 ? setTourStep(null) : setTourStep(tourStep - 1)}>{tourStep === 0 ? "Close" : "Back"}</button>{tourStep < TOUR.length - 1 ? <button className="demo-primary" onClick={() => setTourStep(tourStep + 1)}>Next <ArrowRight size={14}/></button> : <button className="demo-primary" onClick={() => { setTourStep(null); void runMayaScenario(); }}>Try the scenario <ArrowRight size={14}/></button>}</div></motion.section></motion.div>}</AnimatePresence>
    </main>
  );
}
