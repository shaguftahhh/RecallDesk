"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import {
  Activity, ArrowUpRight, BrainCircuit, Check, ChevronDown, ChevronLeft,
  CircleHelp, Clock3, Command, Inbox, LogOut, Menu, MessageSquare, Plus, Search,
  Send, Settings, ShieldCheck, Sparkles, UserRound, Users, X,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import type { ConversationRecord, CustomerRecord, MessageRecord } from "@/lib/database.types";
import MemoryEngine from "../components/MemoryEngine";

type Section = "Overview" | "Conversations" | "Memory Center" | "Customers" | "Analytics" | "Settings";
type Memory = { text: string; type: string; [key: string]: unknown };
const NAV: { label: Section; icon: typeof Activity; note?: string }[] = [
  { label: "Overview", icon: Activity },
  { label: "Conversations", icon: Inbox },
  { label: "Memory Center", icon: BrainCircuit },
  { label: "Customers", icon: Users },
  { label: "Analytics", icon: Command },
  { label: "Settings", icon: Settings },
];
const prettyTime = (value: string) => new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
const shortTime = (value: string) => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(value));
const initials = (value: string) => value.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
const dbMessage = (message: string) => message.toLowerCase().includes("does not exist") || message.includes("PGRST205")
  ? "RecallDesk tables are not available yet. Apply the approved SQL migration in Supabase, then reload."
  : message;

export default function Dashboard() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [section, setSection] = useState<Section>("Overview");
  const [email, setEmail] = useState("");
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [dataAvailable, setDataAvailable] = useState(false);
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [activeId, setActiveId] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [messageDraft, setMessageDraft] = useState("");
  const [memories, setMemories] = useState<Memory[]>([]);
  const [memoryTotal, setMemoryTotal] = useState(0);
  const [memoryQuery, setMemoryQuery] = useState("");
  const [memoryBusy, setMemoryBusy] = useState(false);
  const [memoryState, setMemoryState] = useState("idle");
  const [memoryError, setMemoryError] = useState("");
  const [showNewThread, setShowNewThread] = useState(false);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [notesDraft, setNotesDraft] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [mobileChat, setMobileChat] = useState(false);
  const [compact, setCompact] = useState(() => typeof window !== "undefined" && localStorage.getItem("recalldesk:compact") === "true");

  const active = conversations.find((conversation) => conversation.id === activeId) ?? null;
  const activeCustomer = customers.find((customer) => customer.id === active?.customer_id) ?? null;
  const customerProfile = customers.find((customer) => customer.id === selectedCustomer) ?? null;

  const loadWorkspace = useCallback(async (chooseLatest = false) => {
    setError("");
    const db = getSupabase();
    const [{ data: customerRows, error: customerError }, { data: conversationRows, error: conversationError }] = await Promise.all([
      db.from("rd_customers").select("*").order("created_at", { ascending: false }),
      db.from("rd_conversations").select("*").order("updated_at", { ascending: false }),
    ]);
    const failure = customerError ?? conversationError;
    if (failure) throw new Error(dbMessage(failure.message));
    const nextCustomers = customerRows ?? [];
    const nextConversations = conversationRows ?? [];
    setCustomers(nextCustomers);
    setConversations(nextConversations);
    if (chooseLatest && !activeId && nextConversations[0]) setActiveId(nextConversations[0].id);
    if (selectedCustomer && !nextCustomers.some((customer) => customer.id === selectedCustomer)) setSelectedCustomer("");
  }, [activeId, selectedCustomer]);

  const loadMessages = useCallback(async (conversationId: string) => {
    if (!conversationId) { setMessages([]); return; }
    const { data, error: queryError } = await getSupabase().from("rd_messages")
      .select("*").eq("conversation_id", conversationId).order("created_at", { ascending: true });
    if (queryError) throw new Error(dbMessage(queryError.message));
    setMessages(data ?? []);
  }, []);

  useEffect(() => {
    let alive = true;
    const db = getSupabase();
    db.auth.getUser().then(async ({ data, error: authError }) => {
      if (authError || !data.user) { location.replace("/"); return; }
      if (!alive) return;
      setEmail(data.user.email ?? "");
      try {
        const [{ data: customerRows, error: customerError }, { data: conversationRows, error: conversationError }] = await Promise.all([
          db.from("rd_customers").select("*").order("created_at", { ascending: false }),
          db.from("rd_conversations").select("*").order("updated_at", { ascending: false }),
        ]);
        const failure = customerError ?? conversationError;
        if (failure) throw new Error(dbMessage(failure.message));
        if (!alive) return;
        setCustomers(customerRows ?? []);
        setConversations(conversationRows ?? []);
        setDataAvailable(true);
        if (conversationRows?.[0]) setActiveId(conversationRows[0].id);
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : "Could not load the workspace.");
      } finally { if (alive) setLoading(false); }
    }).catch(() => { if (alive) { setError("Could not verify the signed-in session."); setLoading(false); } });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!activeId) return;
    let alive = true;
    getSupabase().from("rd_messages").select("*").eq("conversation_id", activeId).order("created_at", { ascending: true })
      .then(({ data, error: queryError }) => {
        if (!alive) return;
        if (queryError) setError(dbMessage(queryError.message));
        else setMessages(data ?? []);
      });
    return () => { alive = false; };
  }, [activeId]);

  const reloadMemories = useCallback(async (search = "") => {
    setMemoryBusy(true); setMemoryState("loading"); setMemoryError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      const response = await fetch(`/api/chat${params.size ? `?${params}` : ""}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Hindsight memories could not be loaded.");
      const rows = (data.items ?? data.memories ?? data.results ?? []).map((item: Record<string, unknown>) => ({
        ...item,
        text: String(item.text ?? item.content ?? item.observation ?? "Memory record"),
        type: String(item.type ?? item.kind ?? "memory"),
      }));
      setMemories(rows); setMemoryTotal(Number(data.total ?? rows.length)); setMemoryState(rows.length ? "ready" : "empty");
    } catch (cause) {
      setMemoryError(cause instanceof Error ? cause.message : "Hindsight memories could not be loaded.");
      setMemoryState("error");
    } finally { setMemoryBusy(false); }
  }, []);

  const filteredConversations = useMemo(() => conversations.filter((conversation) => {
    const customer = customers.find((row) => row.id === conversation.customer_id);
    const matchesText = `${customer?.full_name ?? ""} ${customer?.email ?? ""} ${conversation.subject}`.toLowerCase().includes(query.toLowerCase());
    return matchesText && (statusFilter === "all" || conversation.status === statusFilter);
  }), [conversations, customers, query, statusFilter]);
  const filteredCustomers = useMemo(() => customers.filter((customer) =>
    `${customer.full_name} ${customer.email ?? ""} ${customer.company ?? ""}`.toLowerCase().includes(query.toLowerCase())), [customers, query]);
  const totalMessages = messages.length;
  const sevenDayBars = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setDate(date.getDate() - (6 - index));
    const count = conversations.filter((item) => new Date(item.created_at).toDateString() === date.toDateString()).length;
    return { label: new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(date), count };
  }), [conversations]);

  async function createCustomer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!newName.trim() || busy) return;
    setBusy(true); setError("");
    const { data, error: insertError } = await getSupabase().from("rd_customers")
      .insert({ full_name: newName.trim(), email: newEmail.trim() || null })
      .select("*").single();
    setBusy(false);
    if (insertError || !data) { setError(insertError ? dbMessage(insertError.message) : "Customer could not be created."); return; }
    setCustomers((current) => [data, ...current]); setNewName(""); setNewEmail(""); setShowNewCustomer(false);
    setSelectedCustomer(data.id); setToast("Customer profile created");
  }

  async function updateCustomerNotes(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!customerProfile || busy) return;
    setBusy(true); setError("");
    const { data, error: updateError } = await getSupabase().from("rd_customers")
      .update({ notes: notesDraft.trim() || null }).eq("id", customerProfile.id).select("*").single();
    setBusy(false);
    if (updateError || !data) { setError(updateError ? updateError.message : "Profile could not be saved."); return; }
    setCustomers((current) => current.map((customer) => customer.id === data.id ? data : customer));
    setToast("Customer notes saved");
  }

  async function startConversation(customerId: string) {
    if (busy) return;
    setBusy(true); setError("");
    const person = customers.find((customer) => customer.id === customerId);
    const { data, error: insertError } = await getSupabase().from("rd_conversations")
      .insert({ customer_id: customerId, subject: person ? `Support · ${person.full_name}` : "Support conversation", status: "open" })
      .select("*").single();
    setBusy(false);
    if (insertError || !data) { setError(insertError ? dbMessage(insertError.message) : "Conversation could not be created."); return; }
    setConversations((current) => [data, ...current]); setActiveId(data.id); setMobileChat(true); setSection("Conversations"); setShowNewThread(false);
    setToast("New conversation started");
  }

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!active || !messageDraft.trim() || busy) return;
    const draft = messageDraft.trim(); setMessageDraft(""); setBusy(true); setError("");
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: draft, conversationId: active.id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Hindsight could not respond.");
      setMemories(data.memories ?? []); setMemoryState(data.memories?.length ? "ready" : "empty");
      const [{ data: history, error: historyError }, { data: updated, error: convoError }] = await Promise.all([
        getSupabase().from("rd_messages").select("*").eq("conversation_id", active.id).order("created_at", { ascending: true }),
        getSupabase().from("rd_conversations").select("*").eq("id", active.id).single(),
      ]);
      if (historyError || convoError) throw new Error("The response was generated, but refreshed history could not be loaded.");
      setMessages(history ?? []); if (updated) setConversations((current) => [updated, ...current.filter((item) => item.id !== updated.id)]);
      setToast(data.stored ? "Reply generated · memory retained in Hindsight" : "Reply generated");
    } catch (cause) {
      const { data: history } = await getSupabase().from("rd_messages").select("*").eq("conversation_id", active.id).order("created_at", { ascending: true });
      setMessages(history ?? []); setError(cause instanceof Error ? cause.message : "Could not send this message.");
    } finally { setBusy(false); }
  }

  async function changeStatus(status: ConversationRecord["status"]) {
    if (!active) return;
    const resolvedAt = status === "resolved" || status === "closed" ? active.resolved_at ?? new Date().toISOString() : null;
    const { data, error: updateError } = await getSupabase().from("rd_conversations")
      .update({ status, resolved_at: resolvedAt }).eq("id", active.id).select("*").single();
    if (updateError || !data) { setError(updateError?.message ?? "Status could not be changed."); return; }
    setConversations((current) => [data, ...current.filter((item) => item.id !== data.id)]); setToast(`Conversation marked ${status}`);
  }

  async function signOut() { await getSupabase().auth.signOut(); router.replace("/"); }
  function changeSection(next: Section) { setSection(next); setMobileNav(false); setMobileChat(false); setError(""); if (next === "Memory Center" || next === "Analytics") void reloadMemories(next === "Memory Center" ? memoryQuery : ""); }

  if (loading) return <main className="loading-workspace"><span className="brand-symbol"><Sparkles size={17}/></span><span>Opening your workspace…</span></main>;

  return <main className={`workspace-shell ${compact ? "compact" : ""}`}>
    <AnimatePresence>{mobileNav && <motion.button aria-label="Close navigation" className="mobile-scrim" initial={prefersReducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={prefersReducedMotion ? undefined : { opacity: 0 }} transition={{ duration: prefersReducedMotion ? 0 : 0.15 }} onClick={() => setMobileNav(false)}/>}</AnimatePresence>
    <aside className={`workspace-sidebar ${mobileNav ? "mobile-visible" : ""}`}>
      <div className="workspace-brand"><span className="brand-symbol"><Sparkles size={16}/></span><b>recall<span>desk</span></b><button className="mobile-close" aria-label="Close menu" onClick={() => setMobileNav(false)}><X size={17}/></button></div>
      <div className="workspace-switcher"><span className="switcher-mark">R</span><div><b>RecallDesk</b><small>SUPPORT WORKSPACE</small></div></div>
      <div className="side-label">WORKSPACE</div>
      <nav className="side-navigation">{NAV.map(({ label, icon: Icon }) => <button key={label} className={`side-link ${section === label ? "current" : ""}`} onClick={() => changeSection(label)}><Icon size={17}/><span>{label}</span>{label === "Conversations" && <small>{conversations.length}</small>}</button>)}</nav>
      <div className="sidebar-memory"><span className="memory-orbit"><BrainCircuit size={18}/></span><div><b>Long-term memory</b><small>Powered by Hindsight</small></div><span className="live-dot"/></div>
      <div className="sidebar-account"><div className="user-avatar">{initials(email || "RD")}</div><div className="account-copy"><b>{email}</b><small>Workspace owner</small></div><button aria-label="Sign out" onClick={() => void signOut()}><LogOut size={15}/></button></div>
    </aside>

    <section className="workspace-main">
      <header className="workspace-topbar"><div className="breadcrumb"><button className="mobile-menu" aria-label="Open menu" onClick={() => setMobileNav(true)}><Menu size={18}/></button><span>Workspace</span><ChevronLeft className="crumb-slash" size={13}/><b>{section}</b></div><div className="topbar-actions"><span className="secure-label"><ShieldCheck size={14}/> PRIVATE WORKSPACE</span><button className="top-memory" onClick={() => changeSection("Memory Center")}><BrainCircuit size={16}/><span>Memory</span></button><div className="top-avatar">{initials(email || "RD")}</div></div></header>

      <motion.div key={section} className="workspace-content" initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: "easeOut" }}>
        <div className="section-intro"><div><div className="section-eyebrow"><span className="live-dot"/> CUSTOMER SUPPORT <i>/</i> {section.toUpperCase()}</div><h1>{section}</h1><p>{section === "Overview" ? "A clear view of customer support, with context that carries forward." : section === "Conversations" ? "Every thread keeps its history. Hindsight carries useful context between them." : section === "Memory Center" ? "Inspect the persistent customer context Hindsight has actually retained." : section === "Customers" ? "Customer profiles and their support history, owned by your workspace." : section === "Analytics" ? "Operational metrics calculated from your stored support records." : "Your account and workspace preferences."}</p></div>{section !== "Settings" && <button className="button-primary" onClick={() => section === "Customers" ? setShowNewCustomer(true) : setShowNewThread(true)}><Plus size={16}/>{section === "Customers" ? "Add customer" : "New conversation"}</button>}</div>

        {error && <div className="workspace-alert"><CircleHelp size={16}/><span>{error}</span><button aria-label="Dismiss" onClick={() => setError("")}><X size={15}/></button></div>}

        {section === "Overview" && <Overview dataAvailable={dataAvailable} customers={customers} conversations={conversations} activeId={activeId} totalMessages={totalMessages} setSection={changeSection} openConversation={(id) => { setActiveId(id); setMobileChat(true); setSection("Conversations"); }}/ >}
        {section === "Conversations" && (dataAvailable ? <div className={`inbox-layout ${mobileChat ? "mobile-chat" : ""}`}>
          <div className="thread-rail"><div className="rail-heading"><div><b>Inbox</b><small>{filteredConversations.length} conversations</small></div><button aria-label="New conversation" onClick={() => setShowNewThread(true)}><Plus size={16}/></button></div><div className="inbox-tools"><label className="search-control"><Search size={14}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search inbox" aria-label="Search conversations"/></label><select value={statusFilter} aria-label="Filter by status" onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All status</option><option value="open">Open</option><option value="pending">Pending</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></div><div className="thread-scroll">{filteredConversations.map((conversation) => { const person = customers.find((row) => row.id === conversation.customer_id); return <button key={conversation.id} onClick={() => { setActiveId(conversation.id); setMobileChat(true); }} className={`thread-row ${activeId === conversation.id ? "selected" : ""}`}><span className="customer-avatar">{initials(person?.full_name ?? "C")}</span><span className="thread-meta"><b>{person?.full_name ?? "Customer"}</b><small>{conversation.subject}</small><em>{conversation.status}</em></span><time>{shortTime(conversation.updated_at)}</time></button>; })}{!filteredConversations.length && <Empty icon={Inbox} title="Nothing in this view" detail={conversations.length ? "Try another search or status filter." : "Start a conversation with one of your customers."}/>}</div></div>
          <div className="chat-workspace">{active && activeCustomer ? <><div className="chat-toolbar"><button className="chat-back" aria-label="Back to conversation list" onClick={() => setMobileChat(false)}><ChevronLeft size={17}/></button><span className="customer-avatar large">{initials(activeCustomer.full_name)}</span><div className="chat-person"><b>{activeCustomer.full_name}</b><small>{activeCustomer.email || "No email on file"} · {active.subject}</small></div><label className={`status-select ${active.status}`}><span/>{active.status}<select value={active.status} aria-label="Conversation status" onChange={(event) => void changeStatus(event.target.value as ConversationRecord["status"])}><option value="open">Open</option><option value="pending">Pending</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select><ChevronDown size={13}/></label></div><div className="message-stream">{messages.length ? <><div className="stream-date">CONVERSATION HISTORY · {messages.length} MESSAGES</div>{messages.map((item) => <motion.article layout={!prefersReducedMotion} key={item.id} className={`message-line ${item.sender_role === "agent" ? "from-agent" : "from-customer"}`}><div className="message-avatar">{item.sender_role === "agent" ? <Sparkles size={13}/> : initials(activeCustomer.full_name)}</div><div className="message-inner"><div className="message-author"><b>{item.sender_role === "agent" ? "RecallDesk AI" : activeCustomer.full_name}</b><time>{prettyTime(item.created_at)}</time>{item.delivery_status === "failed" && <span className="failed-state">Not delivered</span>}</div><p>{item.body}</p></div></motion.article>)}</> : <Empty icon={MessageSquare} title="A new conversation" detail="Send the first message. Hindsight will look for relevant customer memories before writing back."/>}{busy && <div className="thinking-indicator"><span/><span/><span/> Hindsight is retrieving context</div>}</div><form className="composer" onSubmit={(event) => void sendMessage(event)}><textarea value={messageDraft} onChange={(event) => setMessageDraft(event.target.value)} placeholder="Write a support message…" maxLength={2000} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }}/><div className="composer-foot"><span><Sparkles size={14}/> Hindsight memory enabled <i/> Shift + Enter for a new line</span><button className="send-action" disabled={busy || !messageDraft.trim()}>{busy ? "Thinking…" : "Send reply"}<Send size={14}/></button></div></form></> : <Empty icon={Inbox} title="Choose a conversation" detail="Select a thread or create a new conversation to get started."/>}</div>
          {active && <aside className="customer-inspector"><div className="inspector-heading"><span>CONTEXT</span><button onClick={() => { setSelectedCustomer(active.customer_id); setSection("Customers"); }} aria-label="Open customer profile"><ArrowUpRight size={15}/></button></div><div className="profile-hero"><span className="customer-avatar profile-avatar">{initials(activeCustomer?.full_name ?? "C")}</span><b>{activeCustomer?.full_name}</b><small>{activeCustomer?.email || "Email not provided"}</small></div><div className="inspector-facts"><span>STATUS</span><b className={`text-${active.status}`}>{active.status}</b><span>CREATED</span><b>{new Date(active.created_at).toLocaleDateString()}</b><span>THREAD</span><b>{messages.length} messages</b></div><div className="inspector-memory"><span className="memory-orbit"><BrainCircuit size={16}/></span><div><b>Hindsight memory</b><small>Retrieved before reply</small></div></div>{memories.slice(0, 3).map((memory, index) => <div className="memory-snippet" key={`${index}-${memory.text}`}><small>{memory.type} · RETRIEVED</small><p>{memory.text}</p></div>)}{!memories.length && <p className="inspector-empty">Relevant memories appear here when Hindsight returns them for a response.</p>}</aside>}
        </div> : <DatabaseSetup />)}

        {section === "Customers" && (dataAvailable ? <div className="customer-layout"><div className="customer-directory"><div className="directory-heading"><div><b>Directory</b><small>{customers.length} customer profiles</small></div><label className="search-control"><Search size={14}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a customer" aria-label="Search customers"/></label></div><div className="customer-table-head"><span>CUSTOMER</span><span>EMAIL</span><span>CONVERSATIONS</span><span>LAST ACTIVE</span></div><div className="customer-list">{filteredCustomers.map((customer) => { const count = conversations.filter((item) => item.customer_id === customer.id).length; const latest = conversations.filter((item) => item.customer_id === customer.id).sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0]; return <button key={customer.id} className={`customer-table-row ${selectedCustomer === customer.id ? "picked" : ""}`} onClick={() => { setSelectedCustomer(customer.id); setNotesDraft(customer.notes ?? ""); }}><span className="customer-cell"><span className="customer-avatar">{initials(customer.full_name)}</span><b>{customer.full_name}</b></span><span>{customer.email || "—"}</span><span>{count}</span><span>{latest ? new Date(latest.updated_at).toLocaleDateString() : "No activity"}</span></button>; })}{!filteredCustomers.length && <Empty icon={Users} title="No customer records" detail={customers.length ? "No profiles match this search." : "Add a customer profile to create a support thread."}/>}</div></div><aside className="customer-profile-pane">{customerProfile ? <><div className="profile-topline"><span>CUSTOMER PROFILE</span><span className="profile-live"><i/> STORED IN SUPABASE</span></div><div className="profile-identity"><span className="customer-avatar profile-avatar">{initials(customerProfile.full_name)}</span><div><h2>{customerProfile.full_name}</h2><p>{customerProfile.email || "No email on file"}</p></div></div><div className="profile-detail"><span>COMPANY</span><b>{customerProfile.company || "Not specified"}</b></div><div className="profile-detail"><span>PHONE</span><b>{customerProfile.phone || "Not specified"}</b></div><div className="profile-detail"><span>FIRST SEEN</span><b>{new Date(customerProfile.created_at).toLocaleDateString()}</b></div><form className="notes-form" onSubmit={(event) => void updateCustomerNotes(event)}><label htmlFor="customer-notes">Workspace notes</label><textarea id="customer-notes" value={notesDraft} onChange={(event) => setNotesDraft(event.target.value)} placeholder="Add useful account context…" maxLength={10000}/><button className="button-secondary" disabled={busy}><Check size={14}/> Save notes</button></form><div className="profile-history"><div><b>Conversation history</b><small>Persistent support records</small></div>{conversations.filter((item) => item.customer_id === customerProfile.id).map((conversation) => <button key={conversation.id} onClick={() => { setActiveId(conversation.id); setMobileChat(true); setSection("Conversations"); }}><MessageSquare size={14}/><span><b>{conversation.subject}</b><small>{conversation.status} · {new Date(conversation.updated_at).toLocaleDateString()}</small></span><ArrowUpRight size={14}/></button>)}{!conversations.some((item) => item.customer_id === customerProfile.id) && <p>No conversations yet.</p>}<button className="start-customer-thread" onClick={() => void startConversation(customerProfile.id)}><Plus size={14}/> Start conversation</button></div></> : <Empty icon={UserRound} title="Customer details" detail="Select a customer to inspect their saved profile and support history."/>}</aside></div> : <DatabaseSetup />)}

        {section === "Memory Center" && <div className="memory-center"><section className="memory-intro-panel"><div className="memory-graphic"><div className="memory-ring ring-one"/><div className="memory-ring ring-two"/><span><BrainCircuit size={29}/></span><i className="memory-node node-a"/><i className="memory-node node-b"/><i className="memory-node node-c"/></div><div><div className="section-eyebrow">PERSISTENT CONTEXT <i>/</i> HINDSIGHT CLOUD</div><h2>Customer knowledge that carries forward.</h2><p>These records come from your configured Hindsight bank. RecallDesk fetches and displays returned memories; it does not infer or manufacture them from conversation history.</p><div className="memory-live-label"><span className={`memory-state-dot ${memoryState}`}/>{memoryState === "loading" ? "Retrieving memories…" : memoryState === "error" ? "Memory service unavailable" : `${memories.length} ${memories.length === 1 ? "memory" : "memories"} returned`}</div></div></section><div className="memory-list-heading"><div><h2>Memory records</h2><p>Search Hindsight’s actual stored memories by text.</p></div><form className="memory-search" onSubmit={(event) => { event.preventDefault(); void reloadMemories(memoryQuery); }}><Search size={15}/><input value={memoryQuery} onChange={(event) => setMemoryQuery(event.target.value)} placeholder="Search memory bank…"/><button disabled={memoryBusy}>{memoryBusy ? "Searching" : "Search"}</button></form></div>{memoryError && <div className="workspace-alert"><CircleHelp size={16}/>{memoryError}</div>}{memoryState === "loading" ? <div className="memory-skeletons"><i/><i/><i/></div> : memories.length ? <div className="memory-record-grid">{memories.map((memory, index) => <article className="memory-card" key={`${index}-${memory.text}`}><div className="memory-card-top"><span><BrainCircuit size={15}/>{memory.type}</span><small>HINDSIGHT RECORD</small></div><p>{memory.text}</p><details><summary>Inspect record</summary><pre>{JSON.stringify(memory, null, 2)}</pre></details></article>)}</div> : <Empty icon={BrainCircuit} title={memoryState === "error" ? "Could not load memory" : "No memory records returned"} detail={memoryState === "error" ? "Check the Hindsight server configuration and try again." : "Hindsight returned no records for this bank and search."}/>}
          <div className="memory-separation"><ShieldCheck size={15}/><span><b>Two systems, two jobs</b> Supabase stores owned customer profiles and conversation transcripts. Hindsight stores persistent long-term memory used before AI responses.</span></div></div>}

        {section === "Analytics" && (dataAvailable ? <div className="analytics-view"><div className="analytics-kpis"><div className="analytics-kpi"><small>CONVERSATIONS</small><b>{conversations.length}</b><span>Stored threads</span></div><div className="analytics-kpi"><small>RESOLVED</small><b>{conversations.filter((item) => item.status === "resolved" || item.status === "closed").length}</b><span>Closed with a resolution state</span></div><div className="analytics-kpi"><small>CUSTOMERS</small><b>{customers.length}</b><span>Workspace profiles</span></div><div className="analytics-kpi"><small>HINDSIGHT MEMORIES</small><b>{memoryState === "loading" ? "…" : memoryTotal}</b><span>{memoryState === "error" ? "Could not load memory count" : "Stored records in the configured bank"}</span></div></div><section className="activity-chart"><div className="chart-heading"><div><span>SUPPORT ACTIVITY</span><h2>Conversation starts</h2></div><span className="chart-range">LAST 7 DAYS</span></div>{conversations.length ? <div className="bar-chart">{sevenDayBars.map((item) => <div className="bar-column" key={item.label}><span>{item.count}</span><div><i style={{ height: `${Math.max(4, Math.min(100, (item.count / Math.max(...sevenDayBars.map((bar) => bar.count), 1)) * 100))}%` }}/></div><small>{item.label}</small></div>)}</div> : <Empty icon={Activity} title="No activity to chart" detail="Conversation metrics will appear as real workspace data is created."/>}</section><section className="analytics-note"><Activity size={17}/><div><b>Metric definitions</b><p>Conversation and customer counts come from owner-visible Supabase rows. The memory count comes directly from Hindsight’s list response. The activity plot groups conversation creation timestamps by day. No demo or estimated figures are included.</p></div></section></div> : <DatabaseSetup />)}

        {section === "Settings" && <div className="settings-view"><nav className="settings-nav"><a className="settings-selected" href="#account-section"><UserRound size={16}/> Account</a><a href="#preferences-section"><Settings size={16}/> Preferences</a><a href="#data-privacy-section"><ShieldCheck size={16}/> Data & privacy</a></nav><div className="settings-panel"><div className="settings-title"><span>ACCOUNT & WORKSPACE</span><h2>Your settings</h2><p>Manage your signed-in profile and local workspace preferences.</p></div><div className="settings-account" id="account-section"><span className="top-avatar settings-avatar">{initials(email || "RD")}</span><div><b>{email}</b><small>Authenticated with Supabase</small></div><span className="verified-pill"><ShieldCheck size={13}/> VERIFIED SESSION</span></div><div className="setting-row" id="preferences-section"><div><b>Compact layout</b><small>Reduce spacing in lists for denser workspaces. Saved in this browser.</small></div><button className={`toggle ${compact ? "on" : ""}`} role="switch" aria-checked={compact} aria-label="Toggle compact layout" onClick={() => { const next = !compact; setCompact(next); localStorage.setItem("recalldesk:compact", String(next)); }}><i/></button></div><div className="setting-row"><div><b>Sign out</b><small>End the authenticated session on this device.</small></div><button className="button-secondary" onClick={() => void signOut()}><LogOut size={14}/> Sign out</button></div><div className="privacy-callout" id="data-privacy-section"><ShieldCheck size={17}/><p>Customer and conversation records are protected by Supabase Row Level Security. Hindsight credentials remain server-side.</p></div></div></div>}
      </motion.div>
    </section>

    <AnimatePresence>{(showNewThread || showNewCustomer) && <motion.div className="modal-backdrop" initial={prefersReducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={prefersReducedMotion ? undefined : { opacity: 0 }} transition={{ duration: prefersReducedMotion ? 0 : 0.15 }} onMouseDown={(event) => { if (event.target === event.currentTarget) { setShowNewThread(false); setShowNewCustomer(false); } }}><motion.section className="dialog-panel" initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={prefersReducedMotion ? undefined : { opacity: 0, y: 5 }} transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}><div className="dialog-heading"><span className="brand-symbol">{showNewThread ? <MessageSquare size={16}/> : <Users size={16}/>}</span><div><b>{showNewThread ? "Start a conversation" : "Add a customer"}</b><small>{showNewThread ? "Select an existing customer profile." : "Create an owner-scoped support profile."}</small></div><button aria-label="Close dialog" onClick={() => { setShowNewThread(false); setShowNewCustomer(false); }}><X size={17}/></button></div>{showNewThread ? <div className="dialog-customer-list">{customers.map((customer) => <button key={customer.id} onClick={() => void startConversation(customer.id)} disabled={busy}><span className="customer-avatar">{initials(customer.full_name)}</span><span><b>{customer.full_name}</b><small>{customer.email || "No email"}</small></span><ArrowUpRight size={15}/></button>)}{!customers.length && <Empty icon={Users} title="Add a customer first" detail="A conversation must belong to a saved customer profile."/>}<button className="button-secondary dialog-add-customer" onClick={() => { setShowNewThread(false); setShowNewCustomer(true); }}><Plus size={15}/> Add customer</button></div> : <form className="customer-create-form" onSubmit={(event) => void createCustomer(event)}><label>Full name<input value={newName} onChange={(event) => setNewName(event.target.value)} autoFocus required maxLength={160} placeholder="e.g. Maya Chen"/></label><label>Email address <span>optional</span><input type="email" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} maxLength={320} placeholder="maya@example.com"/></label><button className="button-primary" disabled={busy || !newName.trim()}>{busy ? "Saving…" : "Create customer"}<ArrowUpRight size={15}/></button></form>}</motion.section></motion.div>}</AnimatePresence>
    <AnimatePresence>{toast && <motion.div className="toast-message" initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={prefersReducedMotion ? undefined : { opacity: 0, y: 5 }} transition={{ duration: prefersReducedMotion ? 0 : 0.15 }}><Check size={15}/>{toast}<button onClick={() => setToast("")} aria-label="Dismiss notification"><X size={13}/></button></motion.div>}</AnimatePresence>
  </main>;
}

function Empty({ icon: Icon, title, detail }: { icon: typeof Activity; title: string; detail: string }) {
  return <div className="empty-state"><span><Icon size={20}/></span><b>{title}</b><p>{detail}</p></div>;
}

function DatabaseSetup() {
  return <section className="database-setup"><span><ShieldCheck size={22}/></span><div><div className="section-eyebrow">DATABASE SETUP REQUIRED</div><h2>Persistent workspace records are not ready.</h2><p>Apply the approved additive migration <code>supabase/migrations/20261217000100_recalldesk_core.sql</code> in your Supabase project. This workspace will then load customer and conversation records protected by Row Level Security.</p></div></section>;
}

function Overview({ dataAvailable, customers, conversations, activeId, totalMessages, setSection, openConversation }: {
  dataAvailable: boolean; customers: CustomerRecord[]; conversations: ConversationRecord[]; activeId: string; totalMessages: number;
  setSection: (section: Section) => void; openConversation: (id: string) => void;
}) {
  if (!dataAvailable) return <DatabaseSetup />;
  const activeCount = conversations.filter((item) => item.status === "open" || item.status === "pending").length;
  const resolvedCount = conversations.filter((item) => item.status === "resolved" || item.status === "closed").length;
  const statusGroups = ["open", "pending", "resolved", "closed"].map((status) => ({ status, count: conversations.filter((item) => item.status === status).length }));
  const bars = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() - (6 - index));
    return { label: new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(date), count: conversations.filter((row) => new Date(row.created_at).toDateString() === date.toDateString()).length };
  });
  const maxCount = Math.max(...bars.map((item) => item.count), 1);

  return <div className="overview-view">
    <section className="overview-intel-hero">
      <div className="overview-hero-copy">
        <span className="intel-label"><i/> CUSTOMER INTELLIGENCE <b>·</b> LIVE WORKSPACE</span>
        <h2>Remember more.<br/><em>Resolve with context.</em></h2>
        <p>Support starts with what your team already knows. Follow the work in motion and keep every customer connected to their history.</p>
        <div className="overview-hero-actions">
          <button className="button-primary" onClick={() => setSection("Conversations")}><Plus size={15}/> Start a conversation</button>
          <button className="hero-text-action" onClick={() => setSection("Memory Center")}>Explore memory <ArrowUpRight size={14}/></button>
        </div>
      </div>
      <div className="overview-engine-stage"><MemoryEngine variant="command"/><div className="engine-live-readout"><i/> MEMORY ENGINE <span>READY</span></div></div>
      <span className="hero-index">RD / 01</span>
    </section>

    <section className="conversation-trend-band"><div className="trend-band-heading"><div><span>WORKSPACE PULSE / 07 DAYS</span><b>Conversation starts</b></div><button onClick={() => setSection("Analytics")}>Open analytics <ArrowUpRight size={14}/></button></div><div className="hero-trend-plot" role="img" aria-label={`Conversation starts over seven days: ${bars.map((bar) => `${bar.label} ${bar.count}`).join(", ")}`}><div className="trend-grid"><i/><i/><i/><i/></div><div className="trend-bars">{bars.map((bar, index) => <div className={`trend-bar ${index === bars.length - 1 ? "latest" : ""}`} key={bar.label}><span>{bar.count}</span><i style={{ height: `${Math.max(6, (bar.count / maxCount) * 100)}%` }}/><small>{bar.label}</small></div>)}</div></div></section>

    <div className="overview-metrics intel-stat-strip">
      <div className="intel-stat"><small>Customer profiles</small><b>{customers.length}</b><span>Owned by this workspace</span></div>
      <div className="intel-stat"><small>Active queue</small><b>{activeCount}</b><span>Open and pending cases</span></div>
      <div className="intel-stat"><small>Resolved conversations</small><b>{resolvedCount}</b><span>Closed or resolved</span></div>
      <div className="intel-stat"><small>Messages in selected thread</small><b>{activeId ? totalMessages : "—"}</b><span>{activeId ? "Persistent conversation history" : "Choose a conversation"}</span></div>
    </div>

    <div className="overview-lower intelligence-lower">
      <section className="recent-panel">
        <div className="panel-title"><div><span>RECENT CUSTOMER ACTIVITY</span><h2>Conversations in motion</h2></div><button onClick={() => setSection("Conversations")}>View inbox <ArrowUpRight size={14}/></button></div>
        {conversations.slice(0, 5).map((conversation) => {
          const person = customers.find((customer) => customer.id === conversation.customer_id);
          return <button key={conversation.id} className="recent-row" onClick={() => openConversation(conversation.id)}><span className="customer-avatar">{initials(person?.full_name ?? "C")}</span><span><b>{person?.full_name ?? "Customer"}</b><small>{conversation.subject}</small></span><i className={`status-light ${conversation.status}`}/><small className="recent-status">{conversation.status}</small><time>{new Date(conversation.updated_at).toLocaleDateString()}</time><ArrowUpRight size={14}/></button>;
        })}
        {!conversations.length && <Empty icon={Inbox} title="Your intelligence workspace is ready" detail="Create a customer profile and start a conversation to see real activity here."/>}
      </section>
      <aside className="customer-intelligence-panel">
        <div className="intelligence-panel-heading"><span>WORKSPACE READOUT</span><b>Case mix</b><small>Current stored conversations by status</small></div>
        <div className="case-mix-bar" aria-label="Conversation status distribution">{statusGroups.map(({ status, count }) => <i key={status} className={`mix-${status}`} style={{ width: `${conversations.length ? (count / conversations.length) * 100 : 0}%` }}/>)}</div>
        <div className="case-mix-list">{statusGroups.map(({ status, count }) => <div key={status}><span><i className={`mix-dot mix-${status}`}/>{status}</span><b>{count}</b></div>)}</div>
        <div className="intelligence-footnote"><span>DATA SOURCE</span><b>Supabase workspace records</b><small>Long-term customer context is managed separately by Hindsight.</small></div>
        <button className="intelligence-link" onClick={() => setSection("Analytics")}>Open analytics <ArrowUpRight size={14}/></button>
      </aside>
    </div>
  </div>;
}
