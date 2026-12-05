import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AuthScreen, Splash } from "./gate";
import {
  api, auth, adminUsers, hardRefresh, rehydrate, setErrorHandler, signOut,
  useAdminData, useAuth, useLive, useServerStats, useTyping, sendTyping, type AuditEntry, type Role, type SessionUser,
  startPolling,
} from "./live";
import { Wordmark } from "./Wordmark";
import {
  Home, MessageCircle, Users, BarChart3, Bell, Search, Plus, ChevronRight, Globe, FileText,
  CheckCircle2, Plane, Menu, Phone, Paperclip, Send, ArrowLeft, MoreHorizontal, CalendarDays, Zap,
  ShieldCheck, Briefcase, Mail, Check, X, Sparkles, Headphones, Lock, Sun, Moon, Settings as SettingsIcon,
  Download, Copy, Trash2, TrendingUp, Clock, CheckCheck, UserPlus, Inbox as InboxIcon, Smartphone,
  RotateCcw, Archive, CreditCard, ChevronDown, ArrowUpRight, MapPin, Wifi, BatteryFull, PenLine,
  LogOut, Shield, UserCog, Radio, Ban, Activity,
  type LucideIcon,
} from "lucide-react";
import {
  DOCS, activities, countries, dateLabel, people as seedPeople, reportSeries, seedAutomations,
  seedInvoices, seedThreads, statusTone, timeLabel, clockLabel, money, nextDays, prettyDate, SLOTS,
  type Channel, type Message, type Person, type Status,
} from "./data";
import {
  ActionSheet, Avatar, Badge, Card, ContextMenu, Flag, Glass, Group, NavIcon, Ring, SectionTitle, Sheet,
  Switch, SwipeRow, haptic, useMedia, usePersist, useToast, type SheetAction,
} from "./ui";

type ScreenId = "welcome" | "home" | "inbox" | "chat" | "crm" | "profile" | "automation" | "reports" | "settings" | "admin";
type SheetId =
  | null | "newClient" | "newFlow" | "notifications" | "assistant" | "filter" | "agency" | "security" | "help"
  | "install" | "contact" | "data" | "book" | "doc" | "confirmDelete" | "invoice" | "timeline";

const nav: { id: ScreenId; label: string; icon: LucideIcon }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "inbox", label: "Inbox", icon: MessageCircle },
  { id: "crm", label: "CRM", icon: Users },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "settings", label: "More", icon: Menu },
];

const allScreens: { id: ScreenId; name: string }[] = [
  { id: "welcome", name: "1 · Welcome" },
  { id: "home", name: "2 · Dashboard" },
  { id: "inbox", name: "3 · Inbox" },
  { id: "chat", name: "4 · Live chat" },
  { id: "crm", name: "5 · Visa CRM" },
  { id: "profile", name: "6 · Client profile" },
  { id: "automation", name: "7 · Automations" },
  { id: "reports", name: "8 · Reports" },
  { id: "settings", name: "9 · Settings" },
  { id: "admin", name: "10 · Admin" },
];

const CHANNELS: Channel[] = ["WhatsApp", "Messenger", "Web Bot"];
const uid = () => Math.random().toString(36).slice(2, 9);
const pillMonth = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { month: "short" });
const pillDay = (iso: string) => String(new Date(`${iso}T00:00:00`).getDate());
const spring = { type: "spring" as const, stiffness: 420, damping: 34 };

function chartPoints(pts: number[], w = 320, h = 130) {
  const max = Math.max(...pts);
  const min = Math.min(...pts);
  const span = Math.max(1, max - min);
  return pts.map((p, i) => [7 + (i * (w - 14)) / (pts.length - 1), h - 16 - ((p - min) / span) * (h - 44)] as const);
}
function smoothPath(pts: number[], w = 320, h = 130) {
  const xy = chartPoints(pts, w, h);
  let d = `M${xy[0][0]} ${xy[0][1]}`;
  for (let i = 1; i < xy.length; i++) {
    const [px, py] = xy[i - 1];
    const [x, y] = xy[i];
    const mx = (px + x) / 2;
    d += ` C${mx} ${py} ${mx} ${y} ${x} ${y}`;
  }
  return d;
}

/* ==================================================================== */

/**
 * Government-decision notice, delivered as a native-style notification: it drops
 * in over the header and removes itself after five seconds (or on tap).
 */
function ComplianceNote() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 5000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="vm-toast"
          role="status"
          initial={{ opacity: 0, y: -18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -14, scale: 0.97 }}
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
          onClick={() => setVisible(false)}
        >
          <span className="vm-toastIcon"><ShieldCheck size={17} /></span>
          <div className="vm-toastText">
            <b>Government decision notice</b>
            <p>
              Visa decisions are made by government authorities. VisaMOTion prepares and tracks applications;
              approval, timing and outcomes are decided solely by the embassy, consulate or immigration authority.
            </p>
          </div>
          <button className="vm-toastClose" aria-label="Dismiss" onClick={(e) => { e.stopPropagation(); setVisible(false); }}>
            <X size={15} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------------------------------------------------- hero artwork */
/** Small infographic per banner slide: sparkline, bars, donut, trend, rings. */
function HeroArt({ kind }: { kind: string }) {
  const stroke = "rgba(255,255,255,.92)";
  if (kind === "bars") {
    const bars = [42, 66, 54, 82, 71, 94];
    return (
      <svg className="heroArt" viewBox="0 0 120 84" aria-hidden="true">
        {bars.map((h, i) => (
          <motion.rect
            key={i}
            x={8 + i * 18}
            width="11"
            rx="5.5"
            fill={i === bars.length - 1 ? "rgba(255,255,255,.98)" : "rgba(255,255,255,.42)"}
            initial={{ height: 0, y: 78 }}
            animate={{ height: h, y: 78 - h }}
            transition={{ delay: i * 0.06, duration: 0.5, ease: [0.34, 1.4, 0.5, 1] }}
          />
        ))}
      </svg>
    );
  }
  if (kind === "donut") {
    return (
      <svg className="heroArt" viewBox="0 0 120 84" aria-hidden="true">
        <circle cx="60" cy="42" r="30" fill="none" stroke="rgba(255,255,255,.28)" strokeWidth="11" />
        <motion.circle
          cx="60" cy="42" r="30" fill="none" stroke={stroke} strokeWidth="11" strokeLinecap="round"
          strokeDasharray={2 * Math.PI * 30}
          initial={{ strokeDashoffset: 2 * Math.PI * 30 }}
          animate={{ strokeDashoffset: 2 * Math.PI * 30 * 0.32 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          transform="rotate(-90 60 42)"
        />
        <circle cx="60" cy="42" r="4" fill="rgba(255,255,255,.9)" />
      </svg>
    );
  }
  if (kind === "line") {
    return (
      <svg className="heroArt" viewBox="0 0 120 84" aria-hidden="true">
        <motion.path
          d="M8 66 L32 52 L54 58 L76 34 L98 24 L112 14"
          fill="none" stroke={stroke} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, ease: "easeInOut" }}
        />
        {[[8,66],[32,52],[54,58],[76,34],[98,24],[112,14]].map(([x,y],i) => (
          <motion.circle key={i} cx={x} cy={y} r="2.6" fill="#fff"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + i * 0.1 }} />
        ))}
      </svg>
    );
  }
  if (kind === "rings") {
    return (
      <svg className="heroArt" viewBox="0 0 120 84" aria-hidden="true">
        {[14, 24, 34].map((r, i) => (
          <motion.circle key={r} cx="60" cy="42" r={r} fill="none" stroke={`rgba(255,255,255,${0.55 - i * 0.13})`} strokeWidth="2.2"
            initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: i * 0.12, duration: 0.5 }} />
        ))}
        <motion.circle cx="60" cy="42" r="6" fill="#fff"
          animate={{ scale: [1, 1.18, 1] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }} />
      </svg>
    );
  }
  return (
    <svg className="heroArt" viewBox="0 0 120 84" aria-hidden="true">
      <motion.path d="M18 62 L42 40 L64 50 L92 22" fill="none" stroke={stroke} strokeWidth="3" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9 }} />
      <motion.circle cx="92" cy="22" r="4.5" fill="#fff" animate={{ scale: [1, 1.25, 1] }} transition={{ duration: 2, repeat: Infinity }} />
      <circle cx="18" cy="62" r="3" fill="rgba(255,255,255,.6)" />
    </svg>
  );
}

function Workspace() {
  const session = useAuth();
  /* ---------- persisted (server-backed) ---------- */
  const [dark, setDark] = usePersist("dark", false);
  const [onboarded, setOnboarded] = usePersist("onboarded", false);
  const [roster, setRoster] = useLive<Person[]>("roster", seedPeople);
  const [threads, setThreads] = useLive<Record<string, Message[]>>("threads", seedThreads);
  const [docState, setDocState] = useLive<Record<string, string[]>>(
    "docs",
    Object.fromEntries(seedPeople.map((p) => [p.id, DOCS.slice(0, p.docsDone)])),
  );
  const [notes, setNotes] = useLive<Record<string, string[]>>("notes", {
    p1: ["Prefers WhatsApp after 6pm.", "Needs the 6-month statement window confirmed before filing."],
  });
  const [flows, setFlows] = useLive("automations", seedAutomations);
  const [invoices, setInvoices] = useLive("invoices", seedInvoices);
  const [appts, setAppts] = useLive<Record<string, { date: string; time: string }>>("appts", {});
  const [archived, setArchived] = useLive<string[]>("archived", []);
  const [agency, setAgency] = useLive("agency", {
    name: "VisaMOTion",
    owner: "Nasim Siddiki",
    email: "nasim@firstfly.travel",
    phone: "+880 1711 000 000",
    city: "Dhaka, Bangladesh",
  });
  const [sortNew, setSortNew] = usePersist("sortNew", true);
  const [notif, setNotif] = usePersist("notif", { messages: true, cases: true, digest: false, sounds: true });

  /* ---------- ui ---------- */
  // Signed-in users land straight on the dashboard — the splash + auth gate is
  // the intro now, and the welcome carousel stays available as "Replay onboarding".
  const [screen, setScreen] = useState<ScreenId>("home");
  const dir = useRef(1);
  const [threadId, setThreadId] = useState(roster[0]?.id ?? "p1");
  const [channel, setChannel] = useState("All");
  const [crmTab, setCrmTab] = useState("Clients");
  const [period, setPeriod] = useState("30D");
  const [inboxQuery, setInboxQuery] = useState("");
  const [crmQuery, setCrmQuery] = useState("");
  const [message, setMessage] = useState("");
  const [country, setCountry] = useState<(typeof countries)[number] | null>(null);
  const [slide, setSlide] = useState(0);
  const [sheet, setSheet] = useState<SheetId>(null);
  const [action, setAction] = useState<null | "add" | "crmAdd">(null);
  const [ctx, setCtx] = useState<{ id: string; rect: DOMRect } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [docName, setDocName] = useState<string | null>(null);
  const [newClient, setNewClient] = useState({ name: "", country: countries[0].name, channel: "WhatsApp" as Channel });
  const [newFlow, setNewFlow] = useState({ title: "", sub: "" });
  const [book, setBook] = useState({ date: nextDays()[0].iso, time: SLOTS[0] });
  const [filterStatus, setFilterStatus] = useState<Status | "All">("All");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [installEvt, setInstallEvt] = useState<any>(null);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [touchX, setTouchX] = useState(0);
  const chatRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const pullFrom = useRef<number | null>(null);
  const toast = useToast();
  const adminData = useAdminData();
  const serverStats = useServerStats();
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [editUser, setEditUser] = useState<SessionUser | null>(null);

  const wide = useMedia("(min-width: 1080px)");
  const standalone = useMedia("(display-mode: standalone)") || useMedia("(max-width: 720px)");

  /* ---------- system ---------- */
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  useEffect(() => {
    const h = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e);
    };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark-root", dark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#000000" : "#F3EFE7");
  }, [dark]);

  useEffect(() => {
    setScrolled(false);
    setSearchOpen(false);
    bodyRef.current?.scrollTo({ top: 0 });
  }, [screen]);

  /* server pushes (errors, presence notices) become toasts */
  useEffect(() => {
    setErrorHandler((msg) => toast.push(msg));
  }, [toast]);

  /* load the audit trail when the admin screen opens */
  useEffect(() => {
    if (screen === "admin" && session.user?.role === "admin") {
      api.adminAudit().then((r) => setAudit(r.audit)).catch(() => {});
    }
  }, [screen, session.user?.role]);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
  }, [threads]);

  /* ---------- helpers ---------- */
  const person: Person = roster.find((p) => p.id === threadId) ?? roster[0] ?? seedPeople[0];
  const doneDocs = (id: string) => docState[id] ?? [];
  const openChat = (id: string) => {
    haptic();
    setThreadId(id);
    setRoster((r) => r.map((p) => (p.id === id ? { ...p, unread: 0 } : p)));
    dir.current = 1;
    setScreen("chat");
  };
  const openProfile = (id: string) => {
    haptic();
    setThreadId(id);
    dir.current = 1;
    setScreen("profile");
  };
  const go = (s: ScreenId, d = 1) => {
    haptic();
    dir.current = d;
    setScreen(s);
  };

  const send = (payload?: Partial<Message>) => {
    const text = (payload?.text ?? message).trim();
    if (!text && !payload?.src) return;
    haptic(12);
    const msg: Message = { id: uid(), from: "me", text, time: clockLabel(), kind: payload?.kind ?? "text", src: payload?.src, name: payload?.name };
    setThreads((t) => ({ ...t, [person.id]: [...(t[person.id] ?? []), msg] }));
    setMessage("");
  };
  const attach = (file?: File | null) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => send({ kind: "image", src: String(r.result), name: file.name, text: file.name });
    r.readAsDataURL(file);
  };

  const unreadTotal = roster.reduce((n, p) => n + p.unread, 0);
  const isArchived = (id: string) => archived.includes(id);

  const inboxList = useMemo(() => {
    const q = inboxQuery.toLowerCase();
    let list = roster.filter((p) => (channel === "Archived" ? isArchived(p.id) : !isArchived(p.id) && (channel === "All" || p.channel === channel)));
    list = list.filter((p) => `${p.name} ${p.country} ${p.msg} ${p.status}`.toLowerCase().includes(q));
    return sortNew ? [...list].sort((a, b) => b.unread - a.unread) : list;
  }, [roster, channel, inboxQuery, sortNew, archived]);

  const crmList = useMemo(() => {
    const q = crmQuery.toLowerCase();
    return roster.filter((p) => {
      const tabOk =
        crmTab === "Clients" ? true
          : crmTab === "Leads" ? p.status === "New lead" || p.status === "Action needed"
            : p.status === "Submitted" || p.status === "Approved" || p.status === "In review";
      const f = filterStatus === "All" || p.status === filterStatus;
      return tabOk && f && `${p.name} ${p.country} ${p.visa}`.toLowerCase().includes(q);
    });
  }, [roster, crmTab, crmQuery, filterStatus]);

  const metrics = useMemo(() => {
    const approved = roster.filter((p) => p.status === "Approved").length;
    const filed = roster.filter((p) => p.status === "Submitted").length;
    return { clients: roster.length, apps: roster.filter((p) => p.status !== "New lead").length, approved, filed, lands: new Set(roster.map((p) => p.country)).size };
  }, [roster]);

  const pipeline = useMemo(() => {
    const stages: Status[] = ["New lead", "In review", "Submitted", "Approved"];
    return stages.map((s) => ({ s, n: roster.filter((p) => p.status === s).length }));
  }, [roster]);

  const collected = Object.values(invoices).filter((i) => i.status === "Paid").reduce((n, i) => n + i.amount, 0);
  const outstanding = Object.values(invoices).filter((i) => i.status === "Due").reduce((n, i) => n + i.amount, 0);

  const nextAppt = useMemo(() => {
    const entries = Object.entries(appts).sort((a, b) => (a[1].date + a[1].time).localeCompare(b[1].date + b[1].time));
    const e = entries[0];
    if (!e) return null;
    const p = roster.find((x) => x.id === e[0]);
    return p ? { person: p, ...e[1] } : null;
  }, [appts, roster]);

  const caseNo = (p: Person) => `FF${1000 + roster.findIndex((x) => x.id === p.id)}`;
  const totalDocs = DOCS.length;
  const personDone = doneDocs(person?.id ?? "").length;

  const setStatus = (id: string, status: Status) => {
    setRoster((r) => r.map((p) => (p.id === id ? { ...p, status } : p)));
    toast.push(`Status · ${status}`);
  };

  const addClient = () => {
    const name = newClient.name.trim();
    if (!name) return toast.push("Add a client name", "info");
    const c = countries.find((x) => x.name === newClient.country) ?? countries[0];
    const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
    const palette = ["#DCE8FF", "#FDEBCB", "#EFE8FB", "#DDF3E7", "#FFE3E3", "#E2F4F8", "#F3E8FF"];
    const p: Person = {
      id: `n${uid()}`, name, initials: initials || "N",
      color: palette[Math.floor(Math.random() * palette.length)],
      channel: newClient.channel, flag: c.flag, country: c.name, msg: "New enquiry — no messages yet.",
      time: "Now", unread: 0, status: "New lead", visa: "Visitor visa",
      since: new Date().toLocaleDateString("en-GB", { month: "short", year: "numeric" }),
      email: `${name.toLowerCase().replace(/\s+/g, ".")}@mail.com`, phone: "—", docsDone: 0, docsTotal: DOCS.length,
    };
    setRoster((r) => [p, ...r]);
    setDocState((d) => ({ ...d, [p.id]: [] }));
    setThreads((t) => ({ ...t, [p.id]: [] }));
    setNewClient({ name: "", country: countries[0].name, channel: "WhatsApp" });
    setSheet(null);
    toast.push(`${name} added`);
    setThreadId(p.id);
    dir.current = 1;
    setScreen("profile");
  };

  const addFlow = () => {
    if (!newFlow.title.trim()) return toast.push("Name your workflow", "info");
    setFlows((f) => [{ id: `w${uid()}`, title: newFlow.title.trim(), sub: newFlow.sub.trim() || "Custom workflow", icon: "zap", on: false, runs: 0 }, ...f]);
    setNewFlow({ title: "", sub: "" });
    setSheet(null);
    toast.push("Workflow created");
  };

  const deleteClient = (id: string) => {
    setRoster((r) => r.filter((p) => p.id !== id));
    setArchived((a) => a.filter((x) => x !== id));
    setPendingDelete(null);
    setSheet(null);
    toast.push("Client deleted");
    if (threadId === id) go("crm", -1);
  };

  const exportCsv = () => {
    const rows = [
      ["Name", "Country", "Visa", "Status", "Channel", "Documents", "Fee", "Billing"],
      ...roster.map((p) => [p.name, p.country, p.visa, p.status, p.channel, `${doneDocs(p.id).length}/${totalDocs}`, String(invoices[p.id]?.amount ?? 0), invoices[p.id]?.status ?? "—"]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "firstfly-clients.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.push("CSV exported");
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.push("Copied");
    } catch {
      toast.push("Copy blocked by browser", "info");
    }
  };

  const install = async () => {
    if (installEvt) {
      installEvt.prompt();
      const c = await installEvt.userChoice;
      toast.push(c.outcome === "accepted" ? "Installing…" : "Install dismissed", "info");
      setInstallEvt(null);
      setSheet(null);
    } else toast.push("Use Share → Add to Home Screen", "info");
  };

  const resetAll = async () => {
    setSheet(null);
    if (session.user?.role === "admin") {
      try {
        await api.adminReset();
        await hardRefresh();
        toast.push("Workspace restored to sample data");
        return;
      } catch (err) {
        toast.push((err as Error).message);
        return;
      }
    }
    toast.push("Only an admin can reset the workspace");
  };

  /* ---------- pull to refresh ---------- */
  const pullTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.currentTarget.scrollTop <= 0 && !fullBleedNow) pullFrom.current = e.touches[0].clientY;
  };
  const pullTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (pullFrom.current == null) return;
    const dy = e.touches[0].clientY - pullFrom.current;
    setPull(dy > 0 ? Math.min(72, dy * 0.45) : 0);
  };
  const pullTouchEnd = () => {
    if (pull > 46) {
      setRefreshing(true);
      haptic(14);
      setTimeout(() => {
        setRefreshing(false);
        toast.push("Up to date");
      }, 900);
    }
    setPull(0);
    pullFrom.current = null;
  };

  /* ================================================================ */
  /* screens                                                          */
  /* ================================================================ */

  const welcomeSlides = [
    { t: <>Your journey,<br /><span>beautifully guided.</span></>, b: "Clients, cases, documents and conversations in one calm, glass-clear workspace.", icon: <Globe size={80} strokeWidth={1.4} /> },
    { t: <>Every case,<br /><span>always in view.</span></>, b: "Track applications from first enquiry to approval with a document vault that never loses a scan.", icon: <FileText size={76} strokeWidth={1.4} /> },
    { t: <>Automations that<br /><span>never forget.</span></>, b: "Welcome replies, status updates and follow-ups run quietly in the background — until you approve them.", icon: <Zap size={76} strokeWidth={1.4} /> },
  ];

  const WelcomeScreen = (
    <motion.div key="welcome" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="welcome">
      <div className="welcomeBg"><i /><i /><i /></div>
      <button className="welcomeSkip" onClick={() => { setOnboarded(true); go("home"); }}>Skip</button>
      <div className="welcomeOrb">
        <div className="welcomeOrbit"><i /></div>
        <AnimatePresence mode="wait">
          <motion.div
            key={slide}
            className="welcomeGlobe"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1, y: [0, -7, 0] }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ y: { duration: 5, repeat: Infinity, ease: "easeInOut" }, opacity: { duration: 0.25 }, scale: { duration: 0.35 } }}
          >
            {welcomeSlides[slide].icon}
          </motion.div>
        </AnimatePresence>
        <motion.div className="welcomePlane" animate={{ rotate: [-16, -2, -16] }} transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}>
          <Plane size={20} />
        </motion.div>
        <span className="welcomeSpark a">✦</span><span className="welcomeSpark b">✧</span>
      </div>

      <div
        className="welcomeCard"
        onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - touchX;
          if (Math.abs(dx) > 45) setSlide((s) => (s + (dx < 0 ? 1 : welcomeSlides.length - 1)) % welcomeSlides.length);
        }}
      >
        <div className="eyebrow" style={{ marginBottom: 8 }}>Smart visa agency</div>
        <AnimatePresence mode="wait">
          <motion.div key={slide} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }}>
            <h1>{welcomeSlides[slide].t}</h1>
            <p>{welcomeSlides[slide].b}</p>
          </motion.div>
        </AnimatePresence>
        <div className="sliderDots">
          {welcomeSlides.map((_, i) => <button key={i} className={i === slide ? "selected" : ""} onClick={() => setSlide(i)} aria-label={`Slide ${i + 1}`} />)}
        </div>
        <button
          className="btn primary wide"
          onClick={() => {
            if (slide < welcomeSlides.length - 1) setSlide(slide + 1);
            else { setOnboarded(true); go("home"); }
          }}
        >
          {slide < welcomeSlides.length - 1 ? "Continue" : "Get started"} <ChevronRight size={18} />
        </button>
        <small>Works offline · your data stays on this device</small>
      </div>
    </motion.div>
  );

  const heroSlides = [
    { tag: "AGENCY OVERVIEW", t: agency.name, s: "Every case, every message.", cta: "Open profile", to: "settings" as ScreenId, kind: "spark" },
    { tag: "VISA CRM", t: `${metrics.apps} active files in view`, s: `${roster.length} clients · ${metrics.approved} approved`, cta: "Open CRM", to: "crm" as ScreenId, kind: "bars" },
    { tag: "INBOX", t: `${unreadTotal} unread conversations`, s: "WhatsApp, Messenger, portal.", cta: "Open inbox", to: "inbox" as ScreenId, kind: "donut" },
    { tag: "REPORTS", t: "Approvals trending up", s: "Analytics with CSV export.", cta: "Open reports", to: "reports" as ScreenId, kind: "line" },
    { tag: "AUTOMATION", t: "Follow-ups run themselves", s: "Reminders that run themselves.", cta: "Open automation", to: "automation" as ScreenId, kind: "rings" },
  ];

  const [heroPaused, setHeroPaused] = useState(false);
  useEffect(() => {
    if (heroPaused) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setSlide((i) => (i + 1) % heroSlides.length), 5400);
    return () => window.clearInterval(timer);
  }, [heroPaused, heroSlides.length]);


  const HomeScreen = (
    <motion.div key="home" initial={{ opacity: 0, x: 14 * dir.current }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.26 }} className="page">
      <div className="largeTitle">
        <div className="largeTitleRow">
          <div>
            <div className="eyebrow">{dateLabel()}</div>
            <h1>{timeLabel()},<br />{agency.owner.split(" ")[0]} <span className="verifiedDot"><Check size={9} strokeWidth={4} /></span></h1>
          </div>
          <button onClick={() => go("settings")} aria-label="Profile" style={{ position: "relative", marginTop: 4 }}>
            <Avatar initials="NS" size={42} bg="#DCE8FF" />
          </button>
        </div>
      </div>

      <div
        className="hero"
        onPointerEnter={() => setHeroPaused(true)}
        onPointerLeave={() => setHeroPaused(false)}
        onTouchStart={(e) => { setHeroPaused(true); setTouchX(e.touches[0].clientX); }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - touchX;
          if (Math.abs(dx) > 45) setSlide((slide + (dx < 0 ? 1 : heroSlides.length - 1)) % heroSlides.length);
          setHeroPaused(false);
        }}
      >
        <div className="heroTop">
          <span className="heroTag"><Sparkles size={11} /> {heroSlides[slide].tag}</span>
          <span className="heroPage">0{slide + 1} / 0{heroSlides.length}</span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={slide}
            initial={{ opacity: 0, y: 10, filter: "blur(3px)" }}
            animate={{ opacity: 1, y: 0, filter: "none" }}
            exit={{ opacity: 0, y: -8, filter: "blur(3px)" }}
            transition={{ duration: 0.34, ease: [0.34, 1.3, 0.5, 1] }}
            className="heroBody"
          >
            <div className="heroCopy">
              <h2>{heroSlides[slide].t}</h2>
              <p>{heroSlides[slide].s}</p>
            </div>
            <HeroArt kind={heroSlides[slide].kind} />
          </motion.div>
        </AnimatePresence>

        <button
          className="heroLink"
          onClick={(e) => { e.stopPropagation(); go(heroSlides[slide].to); }}
        >
          {heroSlides[slide].cta} <ChevronRight size={14} />
        </button>
        <div className="heroGlow" />
        <div className="heroDots">
          {heroSlides.map((_, i) => (
            <button
              key={i}
              aria-label={`Slide ${i + 1}`}
              onClick={(e) => { e.stopPropagation(); setSlide(i); }}
              className={slide === i ? "sel" : ""}
            >
              {slide === i && <motion.i layoutId="heroDot" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            </button>
          ))}
        </div>
        <div className="heroProgress" key={`p-${slide}-${heroPaused}`}>
          <motion.span
            initial={{ scaleX: 0 }}
            animate={{ scaleX: heroPaused ? 0.35 : 1 }}
            transition={{ duration: heroPaused ? 0.3 : 5.2, ease: "linear" }}
          />
        </div>
      </div>

      {nextAppt && (
        <>
          <SectionTitle right={<button onClick={() => { setBook({ date: nextAppt.date, time: nextAppt.time }); setThreadId(nextAppt.person.id); setSheet("book"); }}>Reschedule</button>}>Next consultation</SectionTitle>
          <button className="apptCard" style={{ width: "100%", textAlign: "left" }} onClick={() => openProfile(nextAppt.person.id)}>
            <div className="apptDate"><small>{pillMonth(nextAppt.date)}</small><b>{pillDay(nextAppt.date)}</b></div>
            <div className="apptInfo">
              <b>{nextAppt.person.name}</b>
              <small>{nextAppt.time} · <Flag e={nextAppt.person.flag} w={15} /> {nextAppt.person.country} · {nextAppt.person.visa}</small>
            </div>
            <ChevronRight size={17} className="chev" />
          </button>
        </>
      )}

      <SectionTitle right={<span>TAP TO START</span>}>Quick actions</SectionTitle>
      <div className="quickrow">
        <button onClick={() => { haptic(); setSheet("newClient"); }}><span><Plus size={19} /></span>New client</button>
        <button onClick={() => { haptic(); setThreadId(roster[0].id); setBook({ date: nextDays()[0].iso, time: SLOTS[0] }); setSheet("book"); }}><span><CalendarDays size={18} /></span>Book</button>
        <button onClick={() => setSheet("assistant")}><span><Sparkles size={18} /></span>Assistant</button>
      </div>

      <SectionTitle right={<span>THIS MONTH</span>}>At a glance</SectionTitle>
      <div className="metricGrid">
        {([
          [String(metrics.clients), "Clients", Users, "#E4ECFF", "#2B6BFF"],
          [String(metrics.apps), "Applications", FileText, "#EFE8FB", "#7A55D6"],
          [String(metrics.approved), "Approved", CheckCircle2, "#DDF3E7", "#17935F"],
          [String(metrics.lands), "Countries", Globe, "#FDEBCB", "#C9800F"],
        ] as [string, string, LucideIcon, string, string][]).map(([v, l, I, bg, fg], i) => (
          <motion.div key={l} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 + i * 0.04, ...spring }}>
            <div className="metricCard">
              <span className="metricIcon" style={{ background: bg, color: fg }}><I size={17} /></span>
              <b>{v}</b><small>{l}</small>
            </div>
          </motion.div>
        ))}
      </div>

      <SectionTitle right={<button onClick={() => go("crm")}>Open CRM <ChevronRight size={13} /></button>}>Case pipeline</SectionTitle>
      <Card className="pipeline">
        {pipeline.map(({ s, n }) => (
          <div className="pipeRow" key={s}>
            <span className={`pipdot t-${statusTone(s)}`} />
            <span className="pipeName">{s}</span>
            <div className="pipeTrack"><motion.i initial={{ width: 0 }} animate={{ width: `${(n / Math.max(1, metrics.clients)) * 100}%` }} transition={{ duration: 0.7 }} className={`t-${statusTone(s)}`} /></div>
            <b>{n}</b>
          </div>
        ))}
      </Card>

      <SectionTitle right={<span>LIVE</span>}>Recent activity</SectionTitle>
      <Card className="list">
        {activities.map((a) => {
          const I = a.icon === "check" ? CheckCircle2 : a.icon === "file" ? FileText : a.icon === "chat" ? MessageCircle : Plane;
          return (
            <button className="row" key={a.title} onClick={() => go("inbox")}>
              <i className={`activityIcon ai-${a.icon}`}><I size={15} /></i>
              <div className="rowText"><span className="rowTitle">{a.title}</span><span className="rowSub">{a.meta}</span></div>
              <span className="rowValue" style={{ fontSize: 12 }}>{a.time}</span>
            </button>
          );
        })}
      </Card>

      <SectionTitle right={<span className="sectionCount">{countries.length} countries</span>}>Destinations</SectionTitle>
      <div className="flagGrid">
        {countries.map((c, i) => (
          <motion.button
            key={c.name}
            className="flagCard"
            whileTap={{ scale: 0.955 }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.03 * i, duration: 0.34, ease: [0.34, 1.3, 0.5, 1] }}
            onClick={() => { haptic(); setCountry(c); }}
          >
            <span className="flagCardFlag"><Flag e={c.flag} w={40} /></span>
            <span className="flagCardBody">
              <b>{c.name}</b>
              <small>{c.types}</small>
            </span>
            <span className="flagCardCount">{c.apps}</span>
          </motion.button>
        ))}
      </div>
      <div className="groupFooter" style={{ paddingTop: 14 }}>Sample data.</div>
    </motion.div>
  );

  const InboxScreen = (
    <motion.div key="inbox" initial={{ opacity: 0, x: 14 * dir.current }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.26 }} className="page">
      <div className="largeTitle">
        <div className="eyebrow">Communications</div>
        <h1>Inbox</h1>
      </div>
      <div className="search">
        <Search size={17} />
        <input value={inboxQuery} onChange={(e) => setInboxQuery(e.target.value)} placeholder="Search" />
        {inboxQuery ? <button className="clearbtn" onClick={() => setInboxQuery("")} aria-label="Clear"><X size={15} /></button> : null}
      </div>
      <div className="chips">
        {["All", ...CHANNELS, ...(archived.length ? ["Archived"] : [])].map((x) => {
          const n = x === "All" ? roster.filter((p) => !isArchived(p.id)).length : x === "Archived" ? archived.length : roster.filter((p) => p.channel === x && !isArchived(p.id)).length;
          return (
            <button key={x} onClick={() => { haptic(); setChannel(x); }} className={channel === x ? "chosen" : ""}>
              {x}<small>{n}</small>
            </button>
          );
        })}
      </div>
      <div className="inboxLabel">
        <b>{channel === "Archived" ? "Archived" : "Messages"}</b>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          {unreadTotal > 0 && channel !== "Archived" && (
            <button className="textBtn" style={{ fontSize: 13 }} onClick={() => { setRoster((r) => r.map((p) => ({ ...p, unread: 0 }))); toast.push("All read"); }}>
              <CheckCheck size={13} style={{ verticalAlign: -2, marginRight: 3 }} />Read all
            </button>
          )}
          <button className="textBtn" style={{ fontSize: 13 }} onClick={() => { haptic(); setSortNew(!sortNew); }}>
            {sortNew ? "Unread" : "Recent"} <ChevronDown size={12} style={{ verticalAlign: -1 }} />
          </button>
        </div>
      </div>

      <Card className="list">
        <AnimatePresence initial={false}>
          {inboxList.map((p) => (
            <motion.div key={p.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }}>
              <SwipeRow
                onTap={() => openChat(p.id)}
                onLongPress={(rect) => setCtx({ id: p.id, rect })}
                actions={
                  isArchived(p.id)
                    ? [
                        { label: "Restore", icon: RotateCcw, onClick: () => { setArchived((a) => a.filter((x) => x !== p.id)); toast.push("Restored"); } },
                        { label: "Delete", icon: Trash2, destructive: true, onClick: () => { setPendingDelete(p.id); setSheet("confirmDelete"); } },
                      ]
                    : [
                        { label: p.unread ? "Read" : "Unread", icon: CheckCheck, onClick: () => { setRoster((r) => r.map((x) => (x.id === p.id ? { ...x, unread: p.unread ? 0 : 1 } : x))); toast.push(p.unread ? "Marked read" : "Marked unread"); } },
                        { label: "Archive", icon: Archive, onClick: () => { setArchived((a) => [...a, p.id]); toast.push("Archived"); } },
                      ]
                }
              >
                <div className="threadRow">
                  <div className="threadAvatar">
                    <Avatar initials={p.initials} bg={p.color} size={44} />
                    {p.channel === "Web Bot" && <i className="online" />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="threadTop"><b>{p.name}</b><time>{p.time}</time></div>
                    <p className={`threadMsg ${p.unread ? "isUnread" : ""}`}>{p.msg}</p>
                    <div className="threadMeta">
                      <span>{p.channel} · <Flag e={p.flag} w={14} /> {p.country}</span>
                      {p.unread > 0 && <i className="unread">{p.unread}</i>}
                    </div>
                  </div>
                </div>
              </SwipeRow>
            </motion.div>
          ))}
        </AnimatePresence>
        {inboxList.length === 0 && (
          <div className="empty"><InboxIcon size={22} /><b>No conversations</b><span>Try another channel or clear the search.</span></div>
        )}
      </Card>
      <div className="groupFooter" style={{ padding: "8px 4px 0" }}>Swipe a row for quick actions · press and hold for the menu.</div>
    </motion.div>
  );

  const msgs = threads[person?.id] ?? [];
  const ChatScreen = (
    <motion.div key="chat" initial={{ x: 26, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.28, ease: [0.22, 0.9, 0.24, 1] }} className="chatPage">
      <div className="chatNav">
        <button className="chatBack" onClick={() => go("inbox", -1)} aria-label="Back">
          <ArrowLeft size={22} strokeWidth={2.2} />
        </button>
        <button className="chatIdentity" onClick={() => openProfile(person.id)}>
          <b>{person.name}</b>
          <small><i className={online ? "live" : "live off"} />{online ? "Online" : "Offline"} · {person.channel}</small>
        </button>
        <NavIcon icon={Phone} label="Call" onClick={() => setSheet("contact")} tint />
        <NavIcon icon={MoreHorizontal} label="More" onClick={() => setSheet("contact")} />
      </div>

      <div className="chatScroll" ref={chatRef}>
        <div className="leadCard">
          <div className="leadHead"><b>Case summary</b><Badge tone={statusTone(person.status)}>{person.status}</Badge></div>
          <div className="leadGrid">
            <span>Visa</span><b>{person.visa}</b>
            <span>Destination</span><b><Flag e={person.flag} w={16} /> {person.country}</b>
            <span>Documents</span><b>{doneDocs(person.id).length} of {totalDocs}</b>
          </div>
          <button className="leadOpen" onClick={() => openProfile(person.id)}>Open case <ArrowUpRight size={14} /></button>
        </div>
        <div className="chatSpacer" />
        <div className="datePill">Today</div>
        {msgs.map((m, i) => (
          <motion.div
            key={m.id}
            className={`bubble ${m.from}`}
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: Math.min(i * 0.025, 0.2), ...spring }}
          >
            {m.kind === "image" && m.src ? <img className="chatImg" src={m.src} alt={m.name ?? "attachment"} /> : m.text}
            <small>{m.time}{m.from === "me" && <CheckCheck size={12} />}</small>
          </motion.div>
        ))}
        {msgs.length === 0 && <div className="empty"><MessageCircle size={22} /><b>No messages yet</b><span>Say hello with a quick reply below.</span></div>}
      </div>

      <div className="chatFoot">
        <div className="quickReplies">
          {["Visa requirements", "Document list", "Processing time", "Book a call"].map((x) => (
            <button key={x} onClick={() => { haptic(); setMessage(x); }}>{x}</button>
          ))}
        </div>
        <div className="composer">
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { attach(e.target.files?.[0]); e.currentTarget.value = ""; }} />
          <button className="composerIcon" aria-label="Attach" onClick={() => fileRef.current?.click()}><Paperclip size={19} /></button>
          <input value={message} onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder={`Message ${person.name.split(" ")[0]}…`} />
          <button className="send" onClick={() => send()} aria-label="Send" disabled={!message.trim()}><Send size={16} /></button>
        </div>
      </div>
    </motion.div>
  );

  const CrmScreen = (
    <motion.div key="crm" initial={{ opacity: 0, x: 14 * dir.current }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.26 }} className="page">
      <div className="largeTitle">
        <div className="eyebrow">Case management</div>
        <h1>Visa CRM</h1>
      </div>
      <div className="segmented">
        {["Clients", "Applications", "Leads"].map((x) => (
          <button className={crmTab === x ? "on" : ""} key={x} onClick={() => { haptic(); setCrmTab(x); }}>
            {x}{crmTab === x && <motion.i layoutId="segpill" className="segpill" transition={spring} />}
          </button>
        ))}
      </div>
      <div className="search" style={{ marginBottom: 4 }}>
        <Search size={17} />
        <input value={crmQuery} onChange={(e) => setCrmQuery(e.target.value)} placeholder={`Search ${crmTab.toLowerCase()}`} />
        <button className="clearbtn" onClick={() => { haptic(); setSheet("filter"); }} aria-label="Filter">
          <SettingsIcon size={16} />
          {filterStatus !== "All" && <i className="filterdot" />}
        </button>
      </div>
      {filterStatus !== "All" && (
        <button className="activeFilter" onClick={() => setFilterStatus("All")}>{filterStatus} <X size={12} /></button>
      )}
      <div className="inboxLabel"><b>{crmTab}</b><span>{crmList.length} records</span></div>

      {crmTab === "Applications" ? (
        <div className="appList">
          {crmList.map((p) => (
            <motion.button key={p.id} layout className="appCard" whileTap={{ scale: 0.985 }} onClick={() => openProfile(p.id)}>
              <div className="appTop">
                <span className="appFlag"><Flag e={p.flag} w={20} /></span>
                <div><b>{p.visa}</b><small>{p.name} · {p.country}</small></div>
                <Badge tone={statusTone(p.status)}>{p.status}</Badge>
              </div>
              <div className="appBottom">
                <Ring value={(doneDocs(p.id).length / totalDocs) * 100} size={40} stroke={4} label={`${doneDocs(p.id).length}/${totalDocs}`} />
                <div className="appMeta"><span>Case #{caseNo(p)}</span><span>Opened {p.since}</span></div>
                <ChevronRight size={16} className="chev" />
              </div>
            </motion.button>
          ))}
          {crmList.length === 0 && <div className="empty"><FileText size={22} /><b>No applications</b><span>Nothing matches this filter.</span></div>}
        </div>
      ) : (
        <Card className="list">
          <AnimatePresence initial={false}>
            {crmList.map((p) => (
              <motion.div key={p.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }}>
                <SwipeRow
                  onTap={() => openProfile(p.id)}
                  onLongPress={(rect) => setCtx({ id: p.id, rect })}
                  actions={[
                    { label: "Message", icon: MessageCircle, onClick: () => openChat(p.id) },
                    { label: "Approve", icon: CheckCircle2, onClick: () => setStatus(p.id, "Approved") },
                  ]}
                >
                  <div className="row">
                    <Avatar initials={p.initials} bg={p.color} size={40} />
                    <div className="rowText">
                      <span className="rowTitle">{p.name}</span>
                      <span className="rowSub"><Flag e={p.flag} w={14} /> {p.country}</span>
                    </div>
                    <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                    <ChevronRight size={16} className="chev" />
                  </div>
                </SwipeRow>
              </motion.div>
            ))}
          </AnimatePresence>
          {crmList.length === 0 && <div className="empty"><Users size={22} /><b>No records</b><span>Try another tab or search.</span></div>}
        </Card>
      )}
      <div className="groupFooter" style={{ padding: "10px 4px 0" }}>Client records live in this browser only.</div>
    </motion.div>
  );

  const invoice = invoices[person?.id];
  const appt = appts[person?.id];

  const ProfileScreen = (
    <motion.div key="profile" initial={{ opacity: 0, x: 20 * dir.current }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.26 }} className="page">
      <div className="profileHero">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={spring}>
          <Avatar initials={person.initials} size={76} bg={person.color} />
        </motion.div>
        <h2>{person.name}</h2>
        <div className="meta">Client · #{caseNo(person)} · since {person.since}</div>
        <Badge tone={statusTone(person.status)}>{person.status}</Badge>
      </div>

      <div className="contactRow">
        {([[Phone, "Call"], [MessageCircle, "Message"], [Mail, "Email"], [MoreHorizontal, "More"]] as [LucideIcon, string][]).map(([I, l]) => (
          <motion.button
            key={l}
            className="contactBtn"
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              if (l === "Message") openChat(person.id);
              else if (l === "Call") copy(person.phone);
              else if (l === "Email") copy(person.email);
              else setSheet("contact");
            }}
          >
            <i><I size={18} /></i><span>{l}</span>
          </motion.button>
        ))}
      </div>

      <div className="caseCard" style={{ marginBottom: 14 }}>
        <div className="caseHead">
          <span className="caseFlag"><Flag e={person.flag} w={22} /></span>
          <div className="caseHeadText"><small>CASE</small><b>{person.country} · {person.visa}</b></div>
          <Ring value={(personDone / totalDocs) * 100} size={44} stroke={4} label={`${personDone}/${totalDocs}`} />
        </div>
        <div className="progress"><motion.i animate={{ width: `${(personDone / totalDocs) * 100}%` }} transition={{ duration: 0.6 }} /></div>
        <div className="progressRow"><span>Documents complete</span><b>{personDone} of {totalDocs}</b></div>
        <div className="caseActions">
          <button className="btn tinted" onClick={() => setStatus(person.id, "Approved")}><Check size={14} /> Approve</button>
          <button className="btn" onClick={() => setStatus(person.id, "Action needed")}><Clock size={14} /> Needs action</button>
        </div>
      </div>

      <SectionTitle right={appt ? <button onClick={() => { setBook({ date: appt.date, time: appt.time }); setSheet("book"); }}>Change</button> : undefined}>Consultation</SectionTitle>
      {appt ? (
        <button className="apptCard" style={{ width: "100%", textAlign: "left" }} onClick={() => { setBook({ date: appt.date, time: appt.time }); setSheet("book"); }}>
          <div className="apptDate"><small>{pillMonth(appt.date)}</small><b>{pillDay(appt.date)}</b></div>
          <div className="apptInfo"><b>{appt.time} · {prettyDate(appt.date)}</b><small>Office consultation · 30 min</small></div>
          <ChevronRight size={17} className="chev" />
        </button>
      ) : (
        <button className="btn tinted wide" onClick={() => { setBook({ date: nextDays()[0].iso, time: SLOTS[0] }); setSheet("book"); }}>
          <CalendarDays size={17} /> Book consultation
        </button>
      )}

      <SectionTitle right={<button onClick={() => toast.push("Uploads are simulated", "info")}><Plus size={14} /> Add</button>}>Document vault</SectionTitle>
      <Card className="list">
        {DOCS.map((d) => {
          const done = doneDocs(person.id).includes(d);
          return (
            <div className="row" key={d} role="button" tabIndex={0}
              onClick={() => { haptic(); setDocName(d); setSheet("doc"); }}
            >
              <div className={`docIcon ${done ? "done" : ""}`}>{done ? <Check size={16} strokeWidth={3} /> : <FileText size={16} />}</div>
              <div className="rowText"><span className="rowTitle" style={{ fontSize: 15.5 }}>{d}</span><span className="rowSub">{done ? "Reviewed" : "Needed"}</span></div>
              <button
                className={`badge ${done ? "badge-green" : "badge-slate"}`}
                onClick={(e) => {
                  e.stopPropagation();
                  haptic();
                  setDocState((s) => {
                    const cur = s[person.id] ?? [];
                    return { ...s, [person.id]: done ? cur.filter((x) => x !== d) : [...cur, d] };
                  });
                }}
              >
                {done ? "Done" : "Mark"}
              </button>
            </div>
          );
        })}
      </Card>

      <SectionTitle right={invoice ? <Badge tone={invoice.status === "Paid" ? "green" : "amber"}>{invoice.status}</Badge> : <span>NO FEE</span>}>Billing</SectionTitle>
      {invoice ? (
        <Card className="list">
          <button className="row" onClick={() => setSheet("invoice")}>
            <div className="settingIcon si-green" style={{ width: 30, height: 30 }}><CreditCard size={16} /></div>
            <div className="rowText"><span className="rowTitle" style={{ fontSize: 15.5 }}>Service fee</span><span className="rowSub">Issued {invoice.issued}</span></div>
            <span className="invoiceAmount">{money(invoice.amount)}</span>
            <ChevronRight size={15} className="chev" />
          </button>
        </Card>
      ) : (
        <Card><div className="row"><span className="rowSub">No invoice raised for this client yet.</span></div></Card>
      )}

      <SectionTitle right={<span>{notes[person.id]?.length ?? 0} SAVED</span>}>Notes</SectionTitle>
      <Card style={{ padding: 12 }}>
        <div className="noteList">
          {(notes[person.id] ?? []).map((n, i) => (
            <motion.div key={`${n}-${i}`} className="note" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}>
              <span>{n}</span>
              <button onClick={() => setNotes((s) => ({ ...s, [person.id]: (s[person.id] ?? []).filter((_, j) => j !== i) }))} aria-label="Delete note"><X size={12} /></button>
            </motion.div>
          ))}
          {(notes[person.id] ?? []).length === 0 && <span className="rowSub">No notes yet.</span>}
        </div>
        <form className="noteForm" onSubmit={(e) => {
          e.preventDefault();
          const input = e.currentTarget.elements.namedItem("note") as HTMLInputElement;
          if (!input.value.trim()) return;
          setNotes((s) => ({ ...s, [person.id]: [...(s[person.id] ?? []), input.value.trim()] }));
          input.value = "";
          toast.push("Note saved");
        }}>
          <input name="note" placeholder="Add an internal note…" />
          <button type="submit" aria-label="Save note"><Plus size={17} /></button>
        </form>
      </Card>

      <button className="btn wide" style={{ marginTop: 18 }} onClick={() => setSheet("timeline")}>
        <Clock size={16} /> Case timeline
      </button>
      <div className="groupFooter" style={{ textAlign: "center", paddingTop: 14 }}>
        Documents, notes and fees are stored on this device only.
      </div>
    </motion.div>
  );

  const flowIcon = (k: string): LucideIcon =>
    k === "chat" ? MessageCircle : k === "check" ? CheckCircle2 : k === "calendar" ? CalendarDays : k === "file" ? FileText : Zap;

  const AutomationScreen = (
    <motion.div key="automation" initial={{ opacity: 0, x: 14 * dir.current }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.26 }} className="page">
      <div className="largeTitle"><div className="eyebrow">Workflow studio</div><h1>Automations</h1></div>
      <div className="autoBanner">
        <span><Zap size={17} /></span>
        <div style={{ flex: 1 }}><b>Make routine work lighter</b><small>Review every workflow before enabling it live.</small></div>
      </div>
      <div className="segmented">
        {["Workflows", "Triggers", "Actions"].map((x, i) => (
          <button className={i === 0 ? "on" : ""} key={x} onClick={() => i !== 0 && toast.push(`${x} are set per workflow`, "info")}>{x}</button>
        ))}
      </div>
      <div className="groupHeader" style={{ padding: "10px 4px 8px", display: "flex", justifyContent: "space-between" }}>
        <span>Your workflows</span><span>{flows.filter((f) => f.on).length} active</span>
      </div>
      <Card className="list">
        <AnimatePresence initial={false}>
          {flows.map((f) => {
            const I = flowIcon(f.icon);
            return (
              <motion.div key={f.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} className="row" style={{ alignItems: "flex-start", paddingTop: 13, paddingBottom: 13 }}>
                <div className={`autoIcon ${f.on ? "on" : ""}`}><I size={17} /></div>
                <div className="autoText">
                  <b>{f.title}</b>
                  <small>{f.sub}</small>
                  {f.runs > 0 && <span className="runs">{f.runs} runs this month</span>}
                </div>
                <Switch on={f.on} label={`Toggle ${f.title}`} onChange={(v) => {
                  setFlows((l) => l.map((x) => (x.id === f.id ? { ...x, on: v } : x)));
                  toast.push(v ? "Enabled" : "Paused", v ? "ok" : "info");
                }} />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </Card>
      <button className="btn primary wide" style={{ marginTop: 16 }} onClick={() => { haptic(); setSheet("newFlow"); }}><Plus size={17} /> Create workflow</button>
      <Card className="statRow" style={{ marginTop: 14 }}>
        <div><b>{flows.reduce((n, f) => n + f.runs, 0)}</b><small>Automated</small></div>
        <div><b>4.2h</b><small>Saved / week</small></div>
        <div><b>100%</b><small>Reviewed</small></div>
      </Card>
      <div className="groupFooter" style={{ padding: "12px 4px 0" }}>A real workflow must be permissioned and approved before activation.</div>
    </motion.div>
  );

  const series = reportSeries[period];
  const line = smoothPath(series.pts);
  const pts = chartPoints(series.pts);
  const last = pts[pts.length - 1];

  const ReportsScreen = (
    <motion.div key="reports" initial={{ opacity: 0, x: 14 * dir.current }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.26 }} className="page">
      <div className="largeTitle"><div className="eyebrow">Agency insights</div><h1>Reports</h1></div>
      <div className="segmented">
        {["7D", "30D", "3M", "1Y"].map((x) => (
          <button className={period === x ? "on" : ""} key={x} onClick={() => { haptic(); setPeriod(x); }}>
            {x}{period === x && <motion.i layoutId="reportpill" className="segpill" transition={spring} />}
          </button>
        ))}
      </div>
      <div className="chartCard">
        <div className="chartHead">
          <div><small>CLIENT VOLUME</small><h2>{series.delta} <span><TrendingUp size={14} /></span></h2></div>
          <Badge tone="green">{period}</Badge>
        </div>
        <p className="chartCaption">{series.caption}</p>
        <svg viewBox="0 0 320 130" className="chart" preserveAspectRatio="none">
          <defs>
            <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#2B6BFF" stopOpacity=".24" />
              <stop offset="1" stopColor="#2B6BFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="stroke" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#7A55D6" />
              <stop offset="1" stopColor="#2B6BFF" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((g) => <line key={g} x1="0" x2="320" y1={130 * g} y2={130 * g} stroke="currentColor" strokeOpacity=".07" strokeWidth="1" />)}
          <motion.path key={`${period}-f`} d={`${line} L320 130 L0 130Z`} fill="url(#fill)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} />
          <motion.path key={period} d={line} fill="none" stroke="url(#stroke)" strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: "easeOut" }} />
          <motion.circle key={`${period}-d`} cx={last[0]} cy={last[1]} r="4.5" fill="#2B6BFF" stroke="#fff" strokeWidth="2.5" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.7, ...spring }} />
        </svg>
        <div className="chartLabels">{series.labels.map((l) => <span key={l}>{l}</span>)}</div>
      </div>
      <div className="statsGrid">
        {series.stats.map(([v, l], i) => (
          <motion.div key={l} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, ...spring }}>
            <b>{v}</b><small>{l}</small>
          </motion.div>
        ))}
      </div>

      <SectionTitle right={<span>BILLING</span>}>Revenue</SectionTitle>
      <Card className="list">
        <div className="row"><div className="rowText"><span className="rowTitle" style={{ fontSize: 15.5 }}>Collected</span><span className="rowSub">{Object.values(invoices).filter((i) => i.status === "Paid").length} paid invoices</span></div><span className="invoiceAmount" style={{ color: "var(--green)" }}>{money(collected)}</span></div>
        <div className="row"><div className="rowText"><span className="rowTitle" style={{ fontSize: 15.5 }}>Outstanding</span><span className="rowSub">{Object.values(invoices).filter((i) => i.status === "Due").length} awaiting payment</span></div><span className="invoiceAmount" style={{ color: "var(--amber)" }}>{money(outstanding)}</span></div>
      </Card>

      <SectionTitle right={<span>SHARE</span>}>Top destinations</SectionTitle>
      <Card className="barCard">
        {countries.slice(0, 5).map((c, i) => (
          <div className="barRow" key={c.name}>
            <span><Flag e={c.flag} w={16} /> {c.name}</span>
            <div className="barTrack"><motion.i initial={{ width: 0 }} animate={{ width: `${100 - i * 16}%` }} transition={{ duration: 0.7, delay: i * 0.06 }} /></div>
            <b>{32 - i * 5}%</b>
          </div>
        ))}
      </Card>

      <SectionTitle right={<span>CHANNEL</span>}>Where enquiries come from</SectionTitle>
      <Card className="barCard">
        {CHANNELS.map((ch) => {
          const n = roster.filter((p) => p.channel === ch).length;
          const pct = Math.round((n / Math.max(1, roster.length)) * 100);
          return (
            <div className="barRow" key={ch}>
              <span>{ch}</span>
              <div className="barTrack"><motion.i initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }} /></div>
              <b>{pct}%</b>
            </div>
          );
        })}
      </Card>
      <button className="btn wide" style={{ marginTop: 16 }} onClick={exportCsv}><Download size={16} /> Export clients as CSV</button>
      <div className="groupFooter" style={{ padding: "12px 4px 0" }}>Illustrative figures, not live analytics.</div>
    </motion.div>
  );

  const settingRows: [LucideIcon, string, string, string, () => void][] = [
    [Briefcase, "Agency profile", "Name, owner and contact", "si-blue", () => setSheet("agency")],
    [Globe, "Countries & services", `${countries.length} destinations configured`, "si-green", () => setCountry(countries[0])],
    [Zap, "Automations", `${flows.filter((f) => f.on).length} active workflows`, "si-violet", () => go("automation")],
    [Bell, "Notifications", "Alerts and preferences", "si-red", () => setSheet("notifications")],
    [CreditCard, "Billing & invoices", `${money(outstanding)} outstanding`, "si-amber", () => go("reports")],
    [ShieldCheck, "Security & privacy", "Roles, access and audit", "si-slate", () => setSheet("security")],
    [Headphones, "Help & support", "Guides and contact", "si-blue", () => setSheet("help")],
    [Smartphone, "Install app", "Add VisaMOTion to your home screen", "si-green", () => setSheet("install")],
    [RotateCcw, "Data & sample content", "Restore the demo workspace", "si-slate", () => setSheet("data")],
  ];

  const currentUser = session.user;
  const roleLabel =
    currentUser?.role === "admin" ? "Agency admin" : currentUser?.role === "agent" ? "Case agent" : "Read-only viewer";
  const myInitials = (currentUser?.name ?? "FF")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

  const SettingsScreen = (
    <motion.div key="settings" initial={{ opacity: 0, x: 14 * dir.current }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.26 }} className="page">
      <div className="largeTitle"><div className="eyebrow">Workspace</div><h1>Settings</h1></div>
      <Card style={{ marginBottom: 16 }}>
        <button className="ownerRow" style={{ width: "100%" }} onClick={() => setSheet("agency")}>
          <Avatar initials={myInitials} size={56} bg={currentUser?.color ?? "#DCE8FF"} />
          <div className="rowText">
            <b>{currentUser?.name ?? agency.owner}</b>
            <small>{roleLabel} · {agency.name}</small>
            <Badge tone={currentUser?.role === "admin" ? "green" : "blue"}>
              {currentUser?.role === "admin" ? "Admin" : currentUser?.role === "agent" ? "Agent" : "Viewer"}
            </Badge>
          </div>
          <ChevronRight size={17} className="chev" />
        </button>
      </Card>

      <Group header="Agency workspace" footer={`VisaMOTion v1.1.0 · ${online ? "online" : "offline"} · ${roster.length} clients`}>
        {settingRows.map(([I, t, s, cls, fn]) => (
          <button className="row" key={t} onClick={() => { haptic(); fn(); }}>
            <div className={`settingIcon ${cls}`}><I size={17} /></div>
            <div className="rowText"><span className="rowTitle">{t}</span><span className="rowSub">{s}</span></div>
            <ChevronRight size={16} className="chev" />
          </button>
        ))}
        <div className="row">
          <div className={`settingIcon ${dark ? "si-violet" : "si-amber"}`}>{dark ? <Moon size={17} /> : <Sun size={17} />}</div>
          <div className="rowText"><span className="rowTitle">Appearance</span><span className="rowSub">{dark ? "Dark" : "Light"} theme</span></div>
          <Switch on={dark} label="Dark mode" onChange={setDark} />
        </div>
      </Group>

      <Group header="Account" footer={`Signed in as ${currentUser?.email ?? "—"} · ${session.presence.length || 1} device online`}>
        {currentUser?.role === "admin" && (
          <button className="row" onClick={() => { haptic(); go("admin"); }}>
            <div className="settingIcon si-violet"><Users size={17} /></div>
            <div className="rowText"><span className="rowTitle">Team &amp; access</span><span className="rowSub">{adminData.list.length || 1} people · roles, invites, audit</span></div>
            <ChevronRight size={16} className="chev" />
          </button>
        )}
        <div className="row">
          <div className="settingIcon si-blue"><Shield size={17} /></div>
          <div className="rowText"><span className="rowTitle">Your role</span><span className="rowSub">{roleLabel}</span></div>
          <Badge tone={currentUser?.role === "admin" ? "green" : "slate"}>{currentUser?.role ?? "agent"}</Badge>
        </div>
        <button className="row" onClick={() => void signOut()}>
          <div className="settingIcon si-red"><LogOut size={17} /></div>
          <div className="rowText"><span className="rowTitle">Sign out</span><span className="rowSub">End this session on this device</span></div>
          <ChevronRight size={16} className="chev" />
        </button>
      </Group>

      <button className="installBtn" onClick={() => setSheet("install")}><Smartphone size={17} /> Install VisaMOTion <span>PWA</span></button>
      <div className="versionNote">Synced to the agency server · v2.0.0</div>
    </motion.div>
  );

  /* ================================================================ */
  /* sheets                                                           */
  /* ================================================================ */
  const sheets = (
    <>
      <Sheet open={sheet === "newClient"} onClose={() => setSheet(null)} title="New client">
        <p className="sheetLead">Create a case record. Everything is stored locally in this browser.</p>
        <label className="field"><span>Full name</span>
          <input value={newClient.name} onChange={(e) => setNewClient({ ...newClient, name: e.target.value })} placeholder="e.g. Amina Chowdhury" />
        </label>
        <label className="field"><span>Destination</span>
          <select value={newClient.country} onChange={(e) => setNewClient({ ...newClient, country: e.target.value })}>
            {countries.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
          </select>
        </label>
        <div className="field"><span>Channel</span>
          <div className="chips inset">
            {CHANNELS.map((ch) => <button key={ch} className={newClient.channel === ch ? "chosen" : ""} onClick={() => setNewClient({ ...newClient, channel: ch })}>{ch}</button>)}
          </div>
        </div>
        <button className="btn primary wide" style={{ marginTop: 6 }} onClick={addClient}><UserPlus size={17} /> Add client</button>
      </Sheet>

      <Sheet open={!!country} onClose={() => setCountry(null)}>
        {country && (
          <>
            <div className="countryHead"><Flag e={country.flag} w={30} /><div><b>{country.name}</b><small>{country.region} · {country.apps} files</small></div></div>
            <div className="notice"><ShieldCheck size={16} /> Verify requirements, processing times and fees with official government sources before advising a client.</div>
            <div className="sheetGroup">
              <div className="sheetRow"><span>Visa types</span><b>{country.types}</b></div>
              <div className="sheetRow"><span>Processing time</span><b>Verify official source</b></div>
              <div className="sheetRow"><span>Fees</span><b>Not connected</b></div>
              <div className="sheetRow"><span>Caseworker</span><b>{agency.owner}</b></div>
            </div>
            <button className="btn primary wide" onClick={() => { setCountry(null); go("crm"); }}>View related cases <ChevronRight size={16} /></button>
          </>
        )}
      </Sheet>

      <Sheet open={sheet === "notifications"} onClose={() => setSheet(null)} title="Notifications">
        <div style={{ display: "flex", flexDirection: "column", gap: 7, marginBottom: 16 }}>
          <div className="notifRow"><i className="notifDot" /><div><b>Ayesha Rahman replied</b><small>WhatsApp · 12 min ago</small></div></div>
          <div className="notifRow"><i className="notifDot green" /><div><b>Daniel Osei approved</b><small>United Kingdom · 2 hours ago</small></div></div>
          <div className="notifRow"><i className="notifDot amber" /><div><b>2 documents missing</b><small>Lin Mei · needs action</small></div></div>
        </div>
        <div className="groupHeader" style={{ padding: "0 4px 8px" }}>Preferences</div>
        <div className="sheetGroup">
          {([["messages", "New messages"], ["cases", "Case status changes"], ["digest", "Weekly digest"], ["sounds", "Sounds & haptics"]] as [keyof typeof notif, string][]).map(([k, l]) => (
            <div className="sheetRow" key={k}><span>{l}</span><Switch on={notif[k]} label={l} onChange={(v) => setNotif({ ...notif, [k]: v })} /></div>
          ))}
        </div>
        <p className="sheetLead" style={{ fontSize: 12.5 }}>Push notifications require a connected backend; these preferences are saved locally.</p>
      </Sheet>

      <Sheet open={sheet === "assistant"} onClose={() => setSheet(null)} title="Daily assistant" detent="medium">
        <p className="sheetLead">A quick read of your workspace, computed from your own records.</p>
        {[
          { t: `${unreadTotal} unread messages`, s: "Start with the oldest WhatsApp thread.", i: MessageCircle },
          { t: `${outstanding ? money(outstanding) : "$0"} outstanding`, s: "Two invoices are past their issue date.", i: CreditCard },
          { t: `${metrics.approved} approvals this cycle`, s: "Ask for a referral while the result is fresh.", i: CheckCircle2 },
        ].map(({ t, s, i: I }) => (
          <div className="assistRow" key={t}><i><I size={15} /></i><div style={{ flex: 1 }}><b>{t}</b><small>{s}</small></div></div>
        ))}
        <button className="btn primary wide" style={{ marginTop: 16 }} onClick={() => { setSheet(null); go("inbox"); }}>Open inbox <ChevronRight size={16} /></button>
      </Sheet>

      <Sheet open={sheet === "filter"} onClose={() => setSheet(null)} title="Filter records" detent="medium">
        <div className="filterGrid">
          {(["All", "New lead", "In review", "Submitted", "Approved", "Action needed"] as (Status | "All")[]).map((s) => (
            <button key={s} className={filterStatus === s ? "chosen" : ""} onClick={() => { setFilterStatus(s); setSheet(null); }}>{s}</button>
          ))}
        </div>
        <button className="btn wide" onClick={() => { setFilterStatus("All"); setSheet(null); }}>Clear filter</button>
      </Sheet>

      <Sheet open={sheet === "newFlow"} onClose={() => setSheet(null)} title="New workflow">
        <label className="field"><span>Workflow name</span>
          <input value={newFlow.title} onChange={(e) => setNewFlow({ ...newFlow, title: e.target.value })} placeholder="e.g. Remind about missing passport" />
        </label>
        <label className="field"><span>What should it do?</span>
          <input value={newFlow.sub} onChange={(e) => setNewFlow({ ...newFlow, sub: e.target.value })} placeholder="Sends a WhatsApp reminder after 48 hours" />
        </label>
        <div className="notice"><ShieldCheck size={16} /> New workflows start paused. Test with a sample client before enabling.</div>
        <button className="btn primary wide" onClick={addFlow}><Plus size={17} /> Create workflow</button>
      </Sheet>

      <Sheet open={sheet === "contact"} onClose={() => setSheet(null)} title={person?.name ?? "Contact"}>
        <div className="sheetGroup">
          <div className="sheetRow"><span>Phone</span><b>{person?.phone}</b></div>
          <div className="sheetRow"><span>Email</span><b style={{ fontSize: 13 }}>{person?.email}</b></div>
          <div className="sheetRow"><span>Status</span><Badge tone={statusTone(person?.status ?? "New lead")}>{person?.status}</Badge></div>
        </div>
        <div className="btnRow">
          <button className="btn" onClick={() => copy(person?.phone ?? "")}><Copy size={15} /> Number</button>
          <button className="btn" onClick={() => copy(person?.email ?? "")}><Copy size={15} /> Email</button>
        </div>
        <button className="btn primary wide" style={{ marginTop: 8 }} onClick={() => { setSheet(null); openChat(person.id); }}><MessageCircle size={17} /> Open conversation</button>
      </Sheet>

      <Sheet open={sheet === "agency"} onClose={() => setSheet(null)} title="Agency profile">
        <label className="field"><span>Agency name</span><input value={agency.name} onChange={(e) => setAgency({ ...agency, name: e.target.value })} /></label>
        <label className="field"><span>Owner</span><input value={agency.owner} onChange={(e) => setAgency({ ...agency, owner: e.target.value })} /></label>
        <label className="field"><span>Email</span><input value={agency.email} onChange={(e) => setAgency({ ...agency, email: e.target.value })} /></label>
        <label className="field"><span>City</span><input value={agency.city} onChange={(e) => setAgency({ ...agency, city: e.target.value })} /></label>
        <button className="btn primary wide" onClick={() => { setSheet(null); toast.push("Agency profile saved"); }}><Check size={17} /> Save</button>
      </Sheet>

      <Sheet open={sheet === "security"} onClose={() => setSheet(null)} title="Security & privacy">
        <div className="notice"><ShieldCheck size={16} /> Every record stays in your browser's local storage. No server, account or analytics connection exists.</div>
        <div className="sheetGroup">
          <div className="sheetRow"><span>Data location</span><b>This device</b></div>
          <div className="sheetRow"><span>Encryption</span><b>Browser-managed</b></div>
          <div className="sheetRow"><span>Team roles</span><b>Owner (single seat)</b></div>
          <div className="sheetRow"><span>Audit log</span><b>Not connected</b></div>
        </div>
        <button className="btn wide" onClick={() => copy(JSON.stringify(roster.map(({ name, country, status }) => ({ name, country, status })), null, 2))}><Copy size={15} /> Copy client summary</button>
      </Sheet>

      <Sheet open={sheet === "help"} onClose={() => setSheet(null)} title="Help & support">
        <div className="sheetGroup">
          {[
            ["Getting started", "Create a client, add documents, then file the case."],
            ["Offline use", "Install the app and it keeps working without a connection."],
            ["Data & privacy", "All records stay in this browser until you clear them."],
            ["Contact support", "hello@firstfly.travel · replies within one business day."],
          ].map(([t, s]) => (
            <div className="helpRow" key={t}><b>{t}</b><small>{s}</small></div>
          ))}
        </div>
        <button className="btn wide" onClick={() => copy("hello@firstfly.travel")}><Mail size={15} /> Copy support email</button>
      </Sheet>

      <Sheet open={sheet === "install"} onClose={() => setSheet(null)} title="Install VisaMOTion" detent="medium">
        <p className="sheetLead">Install this app for a full-screen, offline-capable experience.</p>
        <div className="installSteps">
          <div><b>iPhone / iPad</b><small>Share <ChevronRight size={11} /> Add to Home Screen</small></div>
          <div><b>Android</b><small>Menu ⋮ <ChevronRight size={11} /> Install app</small></div>
          <div><b>Desktop</b><small>Address bar install icon</small></div>
        </div>
        <button className="btn primary wide" onClick={install}><Download size={17} /> {installEvt ? "Install now" : "Show install steps"}</button>
      </Sheet>

      <Sheet open={sheet === "data"} onClose={() => setSheet(null)} title="Data & sample content">
        <p className="sheetLead">This workspace ships with sample clients so you can feel the flow. Reset anytime.</p>
        <div className="sheetGroup">
          <div className="sheetRow"><span>Clients</span><b>{roster.length}</b></div>
          <div className="sheetRow"><span>Messages</span><b>{Object.values(threads).reduce((n, t) => n + t.length, 0)}</b></div>
          <div className="sheetRow"><span>Workflows</span><b>{flows.length}</b></div>
          <div className="sheetRow"><span>Appointments</span><b>{Object.keys(appts).length}</b></div>
        </div>
        <button className="btn wide" onClick={exportCsv}><Download size={15} /> Export clients as CSV</button>
        <button className="btn destructive wide" style={{ marginTop: 8 }} onClick={resetAll}><Trash2 size={15} /> Restore sample data</button>
      </Sheet>

      {/* team member editor */}
      <Sheet open={!!editUser} onClose={() => setEditUser(null)} title={editUser?.name ?? "Team member"} detent="medium">
        {editUser && (
          <>
            <p className="sheetLead">
              {editUser.email} · joined {new Date(editUser.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
            </p>
            <div className="groupHeader" style={{ padding: "0 2px 8px" }}>Role</div>
            <div className="chips inset">
              {(["admin", "agent", "viewer"] as Role[]).map((r) => (
                <button
                  key={r}
                  className={editUser.role === r ? "chosen" : ""}
                  onClick={() => {
                    void setRole(editUser, r);
                    setEditUser({ ...editUser, role: r });
                  }}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="groupFooter" style={{ padding: "8px 2px 0" }}>
              Admin can manage people and reset data · Agent can run the desk · Viewer is read-only.
            </div>
            <button
              className="btn wide"
              style={{ marginTop: 14 }}
              onClick={() => {
                void toggleDisabled(editUser);
                setEditUser(null);
              }}
            >
              {(editUser as { disabled?: boolean }).disabled ? <Check size={16} /> : <Ban size={16} />}
              {(editUser as { disabled?: boolean }).disabled ? "Enable access" : "Disable access"}
            </button>
            <button className="btn destructive wide" style={{ marginTop: 8 }} onClick={() => void removeUser(editUser)}>
              <Trash2 size={16} /> Remove from workspace
            </button>
          </>
        )}
      </Sheet>

      {/* booking */}
      <Sheet open={sheet === "book"} onClose={() => setSheet(null)} title="Book consultation">
        <p className="sheetLead">{person.name} · <Flag e={person.flag} w={15} /> {person.country}</p>
        <div className="groupHeader" style={{ padding: "0 2px 8px" }}>Date</div>
        <div className="dateGrid">
          {nextDays().map((d) => (
            <button key={d.iso} className={`dateChip ${book.date === d.iso ? "chosen" : ""}`} onClick={() => { haptic(); setBook({ ...book, date: d.iso }); }}>
              <small>{d.label}</small><b>{d.day}</b>
            </button>
          ))}
        </div>
        <div className="groupHeader" style={{ padding: "0 2px 8px" }}>Time</div>
        <div className="slotGrid">
          {SLOTS.map((t) => (
            <button key={t} className={`slotChip ${book.time === t ? "chosen" : ""}`} onClick={() => { haptic(); setBook({ ...book, time: t }); }}>{t}</button>
          ))}
        </div>
        <button
          className="btn primary wide"
          onClick={() => { setAppts((a) => ({ ...a, [person.id]: { ...book } })); setSheet(null); toast.push(`Booked ${prettyDate(book.date)} · ${book.time}`); }}
        >
          <CalendarDays size={17} /> Confirm booking
        </button>
        {appts[person.id] && (
          <button className="btn destructive wide" style={{ marginTop: 8 }} onClick={() => { setAppts((a) => { const c = { ...a }; delete c[person.id]; return c; }); setSheet(null); toast.push("Appointment cancelled", "info"); }}>
            Cancel appointment
          </button>
        )}
      </Sheet>

      {/* document preview */}
      <Sheet open={sheet === "doc"} onClose={() => setSheet(null)} title={docName ?? "Document"}>
        <div className="docSheet">
          <div className="paper">
            <div className="paperHeader">
              <b>{agency.name}</b>
              <span className="paperStamp">{doneDocs(person.id).includes(docName ?? "") ? "Reviewed" : "Pending"}</span>
            </div>
            <p className="paperTitle">{docName}</p>
            <p className="paperSub">Client · {person.name} · #{caseNo(person)}</p>
            <div className="paperBlock" />
            <div className="paperLine w85" /><div className="paperLine w70" /><div className="paperLine" />
            <div className="paperLine w50" /><div className="paperLine w85" /><div className="paperLine w70" />
            <div className="paperFoot"><span>{prettyDate(new Date().toISOString().slice(0, 10))}</span><span>Page 1 of 1</span></div>
          </div>
          <button
            className={`btn wide ${doneDocs(person.id).includes(docName ?? "") ? "" : "primary"}`}
            onClick={() => {
              const d = docName ?? "";
              const done = doneDocs(person.id).includes(d);
              setDocState((s) => {
                const cur = s[person.id] ?? [];
                return { ...s, [person.id]: done ? cur.filter((x) => x !== d) : [...cur, d] };
              });
              toast.push(done ? "Marked as needed" : "Document approved");
            }}
          >
            {doneDocs(person.id).includes(docName ?? "") ? <><X size={17} /> Mark as needed</> : <><Check size={17} /> Approve document</>}
          </button>
        </div>
      </Sheet>

      {/* invoice */}
      <Sheet open={sheet === "invoice"} onClose={() => setSheet(null)} title="Invoice" detent="medium">
        {invoice && (
          <>
            <div className="sheetGroup">
              <div className="sheetRow"><span>Service fee</span><b>{money(invoice.amount)}</b></div>
              <div className="sheetRow"><span>Issued</span><b>{invoice.issued}</b></div>
              <div className="sheetRow"><span>Client</span><b>{person.name}</b></div>
              <div className="sheetRow"><span>Status</span><Badge tone={invoice.status === "Paid" ? "green" : "amber"}>{invoice.status}</Badge></div>
            </div>
            <button
              className={`btn wide ${invoice.status === "Paid" ? "" : "primary"}`}
              onClick={() => {
                setInvoices((s) => ({ ...s, [person.id]: { ...s[person.id], status: s[person.id].status === "Paid" ? "Due" : "Paid" } }));
                toast.push(invoice.status === "Paid" ? "Marked as due" : "Payment recorded");
                setSheet(null);
              }}
            >
              <CreditCard size={17} /> {invoice.status === "Paid" ? "Mark as unpaid" : "Record payment"}
            </button>
          </>
        )}
      </Sheet>

      {/* timeline */}
      <Sheet open={sheet === "timeline"} onClose={() => setSheet(null)} title="Case timeline">
        <Card style={{ marginBottom: 12 }}>
          <div className="timeline">
            {[
              { t: "Case opened", s: `${person.visa} · ${person.since}`, on: true },
              { t: `${doneDocs(person.id).length} of ${totalDocs} documents received`, s: "Document vault", on: doneDocs(person.id).length > 0 },
              { t: `Status · ${person.status}`, s: "Last updated today", on: true },
              { t: appts[person.id] ? `Consultation ${appts[person.id].time} · ${prettyDate(appts[person.id].date)}` : "No consultation booked", s: "Scheduling", on: !!appts[person.id] },
              { t: invoices[person.id] ? `Invoice ${money(invoices[person.id].amount)} · ${invoices[person.id].status}` : "No invoice issued", s: "Billing", on: !!invoices[person.id] },
            ].map((e) => (
              <div className="tlRow" key={e.t}>
                <i className={`tlDot ${e.on ? "on" : ""}`} />
                <div className="tlText"><b>{e.t}</b><small>{e.s}</small></div>
              </div>
            ))}
          </div>
        </Card>
        <button className="btn wide" onClick={() => { setSheet(null); openChat(person.id); }}><MessageCircle size={16} /> Message client</button>
      </Sheet>

      <ActionSheet
        open={sheet === "confirmDelete"}
        onClose={() => { setSheet(null); setPendingDelete(null); }}
        title="Delete this client?"
        message="The record, documents and messages will be removed from this device."
        actions={[{ label: "Delete client", icon: Trash2, destructive: true, onClick: () => pendingDelete && deleteClient(pendingDelete) }]}
      />
    </>
  );

  /* ---------- context menu items ---------- */
  const ctxPerson = ctx ? roster.find((p) => p.id === ctx.id) : null;
  const ctxItems: SheetAction[] = ctxPerson
    ? [
        { label: "Open case", icon: FileText, onClick: () => { setCtx(null); openProfile(ctxPerson.id); } },
        { label: "Message", icon: MessageCircle, onClick: () => { setCtx(null); openChat(ctxPerson.id); } },
        { label: "Book consultation", icon: CalendarDays, onClick: () => { setCtx(null); setThreadId(ctxPerson.id); setBook({ date: nextDays()[0].iso, time: SLOTS[0] }); setSheet("book"); } },
        { label: isArchived(ctxPerson.id) ? "Restore" : "Archive", icon: Archive, onClick: () => { setArchived((a) => (isArchived(ctxPerson.id) ? a.filter((x) => x !== ctxPerson.id) : [...a, ctxPerson.id])); setCtx(null); toast.push(isArchived(ctxPerson.id) ? "Restored" : "Archived"); } },
        { label: "Delete", icon: Trash2, destructive: true, onClick: () => { setCtx(null); setPendingDelete(ctxPerson.id); setSheet("confirmDelete"); } },
      ]
    : [];

  /* ---------- search ---------- */
  const searchResults = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    if (!q) return { clients: [], places: [] as typeof countries, screens: allScreens };
    return {
      clients: roster.filter((p) => `${p.name} ${p.country} ${p.visa} ${p.status}`.toLowerCase().includes(q)),
      places: countries.filter((c) => `${c.name} ${c.region} ${c.types}`.toLowerCase().includes(q)),
      screens: allScreens.filter((s) => s.name.toLowerCase().includes(q)),
    };
  }, [searchQ, roster]);

  const SearchOverlay = searchOpen ? (
    <motion.div className="searchOverlay" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
      <div className="searchBarRow">
        <div className="searchField">
          <Search size={16} />
          <input autoFocus value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder="Clients, countries, screens" />
          {searchQ && <button className="clearbtn" onClick={() => setSearchQ("")} aria-label="Clear"><X size={14} /></button>}
        </div>
        <button className="searchCancel" onClick={() => { setSearchOpen(false); setSearchQ(""); }}>Cancel</button>
      </div>
      <div className="searchBody">
        {!searchQ && (
          <>
            <div className="searchHint">Jump to</div>
            <div className="quickLinks">
              {allScreens.slice(1).map((s) => (
                <button key={s.id} onClick={() => { setSearchOpen(false); go(s.id); }}>{s.name.split("· ")[1]}</button>
              ))}
            </div>
          </>
        )}
        {searchQ && searchResults.clients.length > 0 && (
          <>
            <div className="searchHint">Clients</div>
            <Card className="list" style={{ marginBottom: 16 }}>
              {searchResults.clients.map((p) => (
                <button key={p.id} className="row" onClick={() => { setSearchOpen(false); setSearchQ(""); openProfile(p.id); }}>
                  <Avatar initials={p.initials} bg={p.color} size={34} />
                  <div className="rowText"><span className="rowTitle" style={{ fontSize: 15.5 }}>{p.name}</span><span className="rowSub"><Flag e={p.flag} w={14} /> {p.country}</span></div>
                  <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                </button>
              ))}
            </Card>
          </>
        )}
        {searchQ && searchResults.places.length > 0 && (
          <>
            <div className="searchHint">Destinations</div>
            <Card className="list" style={{ marginBottom: 16 }}>
              {searchResults.places.map((c) => (
                <button key={c.name} className="row" onClick={() => { setSearchOpen(false); setSearchQ(""); setCountry(c); }}>
                  <Flag e={c.flag} w={26} />
                  <div className="rowText"><span className="rowTitle" style={{ fontSize: 15.5 }}>{c.name}</span><span className="rowSub">{c.region} · {c.apps} files</span></div>
                  <MapPin size={16} className="chev" />
                </button>
              ))}
            </Card>
          </>
        )}
        {searchQ && searchResults.screens.length > 0 && (
          <>
            <div className="searchHint">Screens</div>
            <Card className="list">
              {searchResults.screens.map((s) => (
                <button key={s.id} className="row" onClick={() => { setSearchOpen(false); go(s.id); }}>
                  <div className="resultIcon"><Menu size={16} /></div>
                  <div className="rowText"><span className="rowTitle" style={{ fontSize: 15.5 }}>{s.name.split("· ")[1]}</span></div>
                  <ChevronRight size={16} className="chev" />
                </button>
              ))}
            </Card>
          </>
        )}
        {searchQ && !searchResults.clients.length && !searchResults.places.length && !searchResults.screens.length && (
          <div className="empty"><Search size={22} /><b>No results</b><span>Try a client name, country or screen.</span></div>
        )}
      </div>
    </motion.div>
  ) : null;

  /* ================================================================ */
  /* shell                                                            */
  /* ================================================================ */
  /* ------------------------------------------------------------ admin */
  const setRole = async (u: SessionUser, role: Role) => {
    try {
      await api.adminUpdate(u.id, { role });
      adminData.list = adminData.list.map((x) => (x.id === u.id ? { ...x, role } : x));
      setAudit((await api.adminAudit()).audit);
      toast.push(`${u.name} is now ${role}`);
      haptic();
    } catch (err) {
      toast.push((err as Error).message);
    }
  };
  const toggleDisabled = async (u: SessionUser) => {
    try {
      await api.adminUpdate(u.id, { disabled: !(u as SessionUser & { disabled?: boolean }).disabled });
      adminData.list = adminData.list.map((x) =>
        x.id === u.id ? ({ ...x, disabled: !(u as { disabled?: boolean }).disabled } as SessionUser) : x,
      );
      setAudit((await api.adminAudit()).audit);
      toast.push("Access updated");
    } catch (err) {
      toast.push((err as Error).message);
    }
  };
  const removeUser = async (u: SessionUser) => {
    try {
      await api.adminDelete(u.id);
      adminData.list = adminData.list.filter((x) => x.id !== u.id);
      setEditUser(null);
      setAudit((await api.adminAudit()).audit);
      toast.push(`${u.name} removed`);
    } catch (err) {
      toast.push((err as Error).message);
    }
  };

  const people: SessionUser[] = adminData.list.length ? adminData.list : currentUser ? [currentUser] : [];

  const AdminScreen = (
    <motion.div key="admin" initial={{ opacity: 0, x: 14 * dir.current }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.26 }} className="page">
      <div className="largeTitle"><div className="eyebrow">Administration</div><h1>Team &amp; access</h1></div>

      <Card style={{ marginBottom: 16 }}>
        <div className="row" style={{ padding: "14px" }}>
          <div className="settingIcon si-green"><Radio size={17} /></div>
          <div className="rowText">
            <span className="rowTitle">Live now</span>
            <span className="rowSub">{(session.presence.length ? session.presence : [currentUser?.name ?? "you"]).join(" · ")}</span>
          </div>
          <Badge tone="green">{session.presence.length || 1} online</Badge>
        </div>
      </Card>

      <Group header={`People · ${adminData.list.length || 1}`} footer="Admins can change roles, disable access and remove people. At least one active admin is always required.">
        {people.map((u) => (
          <button key={u.id} className="row" onClick={() => { haptic(); setEditUser(u); }}>
            <Avatar initials={u.name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("")} size={38} bg={u.color} />
            <div className="rowText">
              <span className="rowTitle">{u.name}{u.id === currentUser?.id ? " · you" : ""}</span>
              <span className="rowSub">{u.email}</span>
            </div>
            <Badge tone={u.role === "admin" ? "green" : u.role === "agent" ? "blue" : "slate"}>
              {(u as { disabled?: boolean }).disabled ? "Disabled" : u.role}
            </Badge>
          </button>
        ))}
      </Group>

      <Group header="Activity log" footer="Every write in this workspace is recorded server-side.">
        {audit.slice(0, 14).map((e) => (
          <div key={e.id} className="row" style={{ alignItems: "flex-start", paddingTop: 10, paddingBottom: 10 }}>
            <div className="settingIcon si-slate" style={{ marginTop: 2 }}><Activity size={15} /></div>
            <div className="rowText">
              <span className="rowTitle" style={{ fontSize: 14.5 }}>{e.action}</span>
              <span className="rowSub wrap">{e.detail} · {e.actor} · {clockLabel(new Date(e.at))}</span>
            </div>
          </div>
        ))}
        {!audit.length && <div className="row"><div className="rowText"><span className="rowSub">No activity recorded yet.</span></div></div>}
      </Group>

      <button className="btn wide" onClick={async () => { await hardRefresh(); toast.push("Workspace refreshed"); }}>
        <RotateCcw size={15} /> Refresh from server
      </button>
      <div className="groupFooter" style={{ paddingTop: 12, textAlign: "center" }}>
        Server uptime {serverStats ? `${Math.floor(serverStats.uptime)}s` : "—"} · {serverStats?.clients ?? roster.length} clients stored
      </div>
    </motion.div>
  );

  let content: ReactNode;
  switch (screen) {
    case "welcome": content = WelcomeScreen; break;
    case "inbox": content = InboxScreen; break;
    case "chat": content = ChatScreen; break;
    case "crm": content = CrmScreen; break;
    case "profile": content = ProfileScreen; break;
    case "automation": content = AutomationScreen; break;
    case "reports": content = ReportsScreen; break;

    case "settings": content = SettingsScreen; break;
    case "admin": content = AdminScreen; break;
    default: content = HomeScreen;
  }

  const fullBleed = screen === "welcome" || screen === "chat";
  const fullBleedNow = fullBleed;
  const activeTab: ScreenId = screen === "profile" ? "crm" : screen === "automation" ? "settings" : screen;

  const navTitles: Record<string, string> = {
    home: "Home", inbox: "Inbox", crm: "Visa CRM", reports: "Reports", settings: "Settings",
    automation: "Automations", profile: person?.name ?? "Client", welcome: "", chat: "",
  };

  const rightActions = () => {
    switch (screen) {
      case "home":
        return (<>
          <NavIcon icon={Search} label="Search" onClick={() => setSearchOpen(true)} />
          <NavIcon icon={Bell} label="Notifications" onClick={() => setSheet("notifications")} badge={unreadTotal > 0} />
        </>);
      case "inbox":
        return (<>
          <NavIcon icon={Search} label="Search" onClick={() => setSearchOpen(true)} />
          <NavIcon icon={Plus} label="New" tint onClick={() => setAction("add")} />
        </>);
      case "crm":
        return (<>
          <NavIcon icon={Search} label="Search" onClick={() => setSearchOpen(true)} />
          <NavIcon icon={Plus} label="Add client" tint onClick={() => setSheet("newClient")} />
        </>);
      case "reports":
        return (<>
          <NavIcon icon={Download} label="Export" onClick={exportCsv} />
          <NavIcon icon={Search} label="Search" onClick={() => setSearchOpen(true)} />
        </>);
      case "settings":
        return <NavIcon icon={PenLine} label="Edit" tint onClick={() => setSheet("agency")} />;
      case "automation":
        return <NavIcon icon={Plus} label="New workflow" tint onClick={() => setSheet("newFlow")} />;
      case "profile":
        return (<>
          <NavIcon icon={MessageCircle} label="Message" tint onClick={() => openChat(person.id)} />
          <NavIcon icon={MoreHorizontal} label="More" onClick={() => setSheet("contact")} />
        </>);
      default:
        return null;
    }
  };

  const showAppbar = !fullBleed;

  const PhoneShell = (bare: boolean) => (
    <div className={`phone ${dark ? "dark" : ""} ${bare ? "bare" : ""}`}>
      {!bare && (
        <div className="statusbar">
          <span>{clockLabel()}</span>
          <div className="island" />
          <span className="statusRight"><Wifi size={14} strokeWidth={2.4} /><BatteryFull size={18} strokeWidth={2} /></span>
        </div>
      )}

      {showAppbar && (
        <div className={`appbar ${scrolled ? "solid" : ""}`}>
          <div className="navRow">
            <div className="navLeft">
              {screen === "home" ? (
                <button onClick={() => go("home")} style={{ display: "flex", alignItems: "center", gap: 7, paddingLeft: 6 }}>
                  <span className="brandmark"><Plane size={15} /></span>
                  <Wordmark size={16} />
                </button>
              ) : screen === "profile" || screen === "automation" ? (
                <button className="navIcon" aria-label="Back" onClick={() => go(screen === "profile" ? "crm" : "settings", -1)}>
                  <ChevronRight size={24} strokeWidth={2.4} style={{ transform: "rotate(180deg)" }} />
                </button>
              ) : null}
            </div>
            <div className={`navTitle ${scrolled || screen === "profile" || screen === "automation" ? "show" : ""}`}>{navTitles[screen]}</div>
            <div className="navRight">{rightActions()}</div>
          </div>
        </div>
      )}

      <div
        ref={bodyRef}
        className={`screenbody ${fullBleed ? "fixed" : ""}`}
        style={{ transform: pull ? `translateY(${pull}px)` : undefined, transition: pull ? "none" : "transform .25s ease" }}
        onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 26)}
        onTouchStart={pullTouchStart}
        onTouchMove={pullTouchMove}
        onTouchEnd={pullTouchEnd}
      >
        {(pull > 24 || refreshing) && (
          <div className="pullSpin">
            <motion.div animate={{ rotate: refreshing ? 360 : pull * 4 }} transition={refreshing ? { repeat: Infinity, duration: 0.8, ease: "linear" } : { duration: 0 }}>
              <RotateCcw size={14} />
            </motion.div>
          </div>
        )}
        {!fullBleed && <ComplianceNote />}
        {content}
      </div>

      {!fullBleed && (
        <div className="tabbar">
          {nav.map((n) => (
            <button key={n.id} className={`tab ${activeTab === n.id ? "active" : ""}`} onClick={() => go(n.id)}>
              <n.icon size={24} strokeWidth={activeTab === n.id ? 2.2 : 1.8} />
              <span>{n.label}</span>
              {n.id === "inbox" && unreadTotal > 0 && <i className="tabbadge">{unreadTotal}</i>}
            </button>
          ))}
        </div>
      )}

      {!bare && <div className="homebar" />}

      {SearchOverlay}
      {sheets}

      <ContextMenu open={!!ctx} anchor={ctx?.rect ?? null} items={ctxItems} onClose={() => setCtx(null)} title={ctxPerson?.name} />

      <ActionSheet
        open={action === "add"}
        onClose={() => setAction(null)}
        title="Create"
        actions={[
          { label: "New client", icon: UserPlus, sub: "Open a case record", onClick: () => { setAction(null); setSheet("newClient"); } },
          { label: "Book consultation", icon: CalendarDays, sub: "Pick a date and time", onClick: () => { setAction(null); setThreadId(roster[0].id); setBook({ date: nextDays()[0].iso, time: SLOTS[0] }); setSheet("book"); } },
          { label: "New workflow", icon: Zap, sub: "Automate a routine task", onClick: () => { setAction(null); setSheet("newFlow"); } },
          { label: "New message", icon: MessageCircle, sub: "Open the inbox", onClick: () => { setAction(null); go("inbox"); } },
        ]}
      />
      {toast.view}
    </div>
  );

  if (!wide || standalone) {
    return <div className={`stage bareStage ${dark ? "dark" : ""}`}>{PhoneShell(true)}</div>;
  }

  return (
    <div className={`stage ${dark ? "dark" : ""}`}>
      <div className="stagehead">
        <div>
          <div className="stagekicker">FIRST FLY VISA CRM</div>
          <h1>Visa agency <span>workspace</span></h1>
          <p>Real backend · live sync · admin roles · native iOS · installable PWA</p>
        </div>
        <div className="stagetools">
          <span className={`netpill ${online ? "on" : "off"}`}><i />{online ? "Online" : "Offline"}</span>
          <button className="themeToggle" onClick={() => { haptic(); setDark(!dark); }}>
            {dark ? <Sun size={15} /> : <Moon size={15} />} {dark ? "Light" : "Dark"}
          </button>
        </div>
      </div>

      <div className="previewlayout">
        <div className="screenpicker">
          <b>SCREENS</b>
          {allScreens.map((s) => (
            <button key={s.id} className={screen === s.id ? "picked" : ""} onClick={() => go(s.id)}>
              {s.name}
              {screen === s.id && <motion.i layoutId="pickspot" className="pickspot" transition={spring} />}
            </button>
          ))}
          <div className="pickerDivider" />
          <b>TRY THIS</b>
          <button onClick={() => setSearchOpen(true)}><Search size={12} /> Global search</button>
          <button onClick={() => setSheet("newClient")}><UserPlus size={12} /> Create a client</button>
          <button onClick={() => { setThreadId(roster[0].id); setBook({ date: nextDays()[0].iso, time: SLOTS[0] }); setSheet("book"); }}><CalendarDays size={12} /> Book a consultation</button>
          <button onClick={install}><Download size={12} /> Install the app</button>
          <div className="pickerHint">
            <MapPin size={13} /> Swipe rows for actions, press and hold for the menu.
          </div>
        </div>

        <div className="devicewrap">
          <div className="device">
            <div className="devicebutton leftone" /><div className="devicebutton lefttwo" /><div className="devicebutton rightone" />
            {PhoneShell(false)}
          </div>
        </div>

        <aside className="previewinfo">
          <div className="infoicon"><Sparkles size={18} /></div>
          <h3>Native by design</h3>
          <p>Eleven screens with a real Node API behind them — accounts, roles, audit trail and WebSocket sync to every device.</p>
          <ul>
            <li>Large titles that collapse into a blurred nav bar</li>
            <li>Swipe rows, long-press context menus</li>
            <li>Action sheets, spring sheets, haptics</li>
            <li>Consultations, billing and document previews</li>
            <li>Real-time sync, roles and an audit trail</li>
          </ul>
          <div className="whocard">
            <Avatar initials={myInitials} size={38} bg={currentUser?.color ?? "#DCE8FF"} />
            <div>
              <b>{currentUser?.name}</b>
              <small>{roleLabel} · {agency.name}</small>
            </div>
            <Badge tone={auth.online ? "green" : "amber"}>{auth.online ? "Live" : "Offline"}</Badge>
          </div>
          <div className="infostats">
            <div><b>{roster.length}</b><span>clients</span></div>
            <div><b>{unreadTotal}</b><span>unread</span></div>
            <div><b>{money(collected)}</b><span>collected</span></div>
          </div>
          <div className="presenceLine">
            <Radio size={13} />
            {session.presence.length ? `${session.presence.length} device${session.presence.length > 1 ? "s" : ""} online` : "Connected"}
            {serverStats ? ` · server ${Math.floor(serverStats.uptime / 60)}m` : ""}
            {auth.lastSaved ? ` · saved ${new Date(auth.lastSaved).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : ""}
          </div>
          <button className="btn wide" onClick={() => setSearchOpen(true)}><Search size={15} /> Try global search</button>
          <button className="btn wide" onClick={() => { setScreen("welcome"); setSlide(0); }}>Replay onboarding</button>
        </aside>
      </div>
    </div>
  );
}

/* ==================================================================== */
/*  entry: cold-start intro → auth gate → workspace                     */
/* ==================================================================== */
export default function App() {
  const session = useAuth();
  const [intro, setIntro] = useState(() => {
    try {
      return !localStorage.getItem("firstfly:seenIntro");
    } catch {
      return false;
    }
  });

  useEffect(() => {
    void rehydrate();
    startPolling();
    if (!intro) return;
    const t = window.setTimeout(() => {
      setIntro(false);
      try {
        localStorage.setItem("firstfly:seenIntro", "1");
      } catch {
        /* private mode */
      }
    }, 2600);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (intro) return <Splash intro />;
  if (!session.ready) return <Splash />;
  if (!session.user) return <AuthScreen />;
  return <Workspace />;
}
