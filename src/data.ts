export type Status = "New lead" | "In review" | "Submitted" | "Approved" | "Action needed";
export type Channel = "WhatsApp" | "Messenger" | "Web Bot";

export type Person = {
  id: string;
  name: string;
  initials: string;
  color: string;
  channel: Channel;
  flag: string;
  country: string;
  msg: string;
  time: string;
  unread: number;
  status: Status;
  visa: string;
  since: string;
  email: string;
  phone: string;
  docsDone: number;
  docsTotal: number;
};

export type Message = {
  id: string;
  from: "them" | "me";
  text: string;
  time: string;
  kind?: "text" | "image" | "file";
  src?: string;
  name?: string;
};

export const DOCS = [
  "Passport (bio page)",
  "Photo — 35 × 45 mm",
  "Travel insurance",
  "Bank statement (6 months)",
  "Employment letter",
  "Flight itinerary",
  "Accommodation proof",
];

export const people: Person[] = [
  {
    id: "p1",
    name: "Ayesha Rahman",
    initials: "AR",
    color: "#DCE8FF",
    channel: "WhatsApp",
    flag: "🇦🇺",
    country: "Australia",
    msg: "Can you confirm the bank statement requirement?",
    time: "9:41 AM",
    unread: 2,
    status: "In review",
    visa: "Visitor visa · 600",
    since: "Mar 2026",
    email: "ayesha.r@mail.com",
    phone: "+880 1711 204 558",
    docsDone: 5,
    docsTotal: 7,
  },
  {
    id: "p2",
    name: "Marco Petrović",
    initials: "MP",
    color: "#FDEBCB",
    channel: "Messenger",
    flag: "🇷🇸",
    country: "Serbia",
    msg: "I have uploaded the insurance document today.",
    time: "9:12 AM",
    unread: 0,
    status: "Submitted",
    visa: "Visitor visa · C",
    since: "Feb 2026",
    email: "m.petrovic@mail.com",
    phone: "+381 63 118 7742",
    docsDone: 7,
    docsTotal: 7,
  },
  {
    id: "p3",
    name: "Ivan Volkov",
    initials: "IV",
    color: "#EFE8FB",
    channel: "WhatsApp",
    flag: "🇷🇺",
    country: "Russia",
    msg: "How long does the invitation review usually take?",
    time: "8:48 AM",
    unread: 1,
    status: "New lead",
    visa: "Business visa",
    since: "Nov 2026",
    email: "i.volkov@mail.com",
    phone: "+7 916 442 1180",
    docsDone: 1,
    docsTotal: 7,
  },
  {
    id: "p4",
    name: "Zeynep Kaya",
    initials: "ZK",
    color: "#DDF3E7",
    channel: "Web Bot",
    flag: "🇹🇷",
    country: "Türkiye",
    msg: "Interested in the family visitor package.",
    time: "8:20 AM",
    unread: 3,
    status: "New lead",
    visa: "Family visitor",
    since: "Nov 2026",
    email: "z.kaya@mail.com",
    phone: "+90 532 774 9901",
    docsDone: 0,
    docsTotal: 7,
  },
  {
    id: "p5",
    name: "Daniel Osei",
    initials: "DO",
    color: "#FFE3E3",
    channel: "WhatsApp",
    flag: "🇬🇧",
    country: "United Kingdom",
    msg: "The appointment slot for Thursday works for me.",
    time: "Yesterday",
    unread: 0,
    status: "Approved",
    visa: "Student visa · Tier 4",
    since: "Jan 2026",
    email: "d.osei@mail.com",
    phone: "+44 7700 900 812",
    docsDone: 7,
    docsTotal: 7,
  },
  {
    id: "p6",
    name: "Lin Mei",
    initials: "LM",
    color: "#E2F4F8",
    channel: "Messenger",
    flag: "🇨🇦",
    country: "Canada",
    msg: "Do I need a medical exam for a 6-month stay?",
    time: "Yesterday",
    unread: 0,
    status: "Action needed",
    visa: "Visitor visa · TRV",
    since: "Oct 2026",
    email: "lin.mei@mail.com",
    phone: "+1 416 555 0148",
    docsDone: 3,
    docsTotal: 7,
  },
  {
    id: "p7",
    name: "Sofia Rossi",
    initials: "SR",
    color: "#F3E8FF",
    channel: "WhatsApp",
    flag: "🇮🇹",
    country: "Italy",
    msg: "Thank you — received the checklist, very clear.",
    time: "Mon",
    unread: 0,
    status: "In review",
    visa: "Schengen · C",
    since: "Sep 2026",
    email: "s.rossi@mail.com",
    phone: "+39 340 118 9922",
    docsDone: 4,
    docsTotal: 7,
  },
  {
    id: "p8",
    name: "Ahmed Al-Farsi",
    initials: "AF",
    color: "#FFF1D6",
    channel: "Web Bot",
    flag: "🇦🇪",
    country: "United Arab Emirates",
    msg: "Is the golden visa consultation still open?",
    time: "Mon",
    unread: 0,
    status: "New lead",
    visa: "Golden visa",
    since: "Nov 2026",
    email: "ahmed.af@mail.com",
    phone: "+971 50 448 1120",
    docsDone: 0,
    docsTotal: 7,
  },
  {
    id: "p9",
    name: "Nadia Haddad",
    initials: "NH",
    color: "#E7F7EE",
    channel: "Messenger",
    flag: "🇫🇷",
    country: "France",
    msg: "Can we move my interview to next week?",
    time: "Sun",
    unread: 0,
    status: "Submitted",
    visa: "Schengen · D",
    since: "Jul 2026",
    email: "n.haddad@mail.com",
    phone: "+33 6 12 88 44 07",
    docsDone: 7,
    docsTotal: 7,
  },
  {
    id: "p10",
    name: "Kenji Tanaka",
    initials: "KT",
    color: "#E8EEFF",
    channel: "WhatsApp",
    flag: "🇯🇵",
    country: "Japan",
    msg: "Passport renewal is done, sending the new scan.",
    time: "Sat",
    unread: 0,
    status: "Approved",
    visa: "Tourist visa",
    since: "Jun 2026",
    email: "k.tanaka@mail.com",
    phone: "+81 90 7712 3348",
    docsDone: 6,
    docsTotal: 7,
  },
];

export const seedThreads: Record<string, Message[]> = {
  p1: [
    { id: "m1", from: "them", text: "Hi, I need guidance for my Australia visitor visa application.", time: "9:38 AM" },
    { id: "m2", from: "me", text: "Of course. I have your file open — you are 5 of 7 documents through. Which part feels unclear?", time: "9:39 AM" },
    { id: "m3", from: "them", text: "Can you confirm the bank statement requirement?", time: "9:41 AM" },
    { id: "m4", from: "them", text: "My statement is issued monthly, so I want to make sure the 6-month window is accepted.", time: "9:41 AM" },
  ],
  p2: [
    { id: "m1", from: "them", text: "I have uploaded the insurance document today.", time: "9:10 AM" },
    { id: "m2", from: "me", text: "Received — that completes your checklist. I'll submit the file this afternoon and confirm the reference number.", time: "9:12 AM" },
  ],
  p3: [
    { id: "m1", from: "them", text: "How long does the invitation review usually take?", time: "8:46 AM" },
    { id: "m2", from: "me", text: "For a business invitation we usually see a decision in 10–15 working days. I'll confirm with the consulate before we file.", time: "8:48 AM" },
  ],
  p4: [
    { id: "m1", from: "them", text: "Interested in the family visitor package.", time: "8:20 AM" },
    { id: "m2", from: "them", text: "We are four travellers, two adults and two children.", time: "8:21 AM" },
  ],
  p5: [
    { id: "m1", from: "me", text: "Great news — your student visa was approved. Passport collection is Thursday.", time: "Yesterday" },
    { id: "m2", from: "them", text: "The appointment slot for Thursday works for me.", time: "Yesterday" },
  ],
  p6: [
    { id: "m1", from: "them", text: "Do I need a medical exam for a 6-month stay?", time: "Yesterday" },
    { id: "m2", from: "me", text: "For stays under 6 months it is normally not required, but let me verify the current rule for your nationality.", time: "Yesterday" },
  ],
  p7: [
    { id: "m1", from: "me", text: "I've sent the Schengen checklist to your email as a PDF.", time: "Mon" },
    { id: "m2", from: "them", text: "Thank you — received the checklist, very clear.", time: "Mon" },
  ],
  p8: [
    { id: "m1", from: "them", text: "Is the golden visa consultation still open?", time: "Mon" },
  ],
  p9: [
    { id: "m1", from: "them", text: "Can we move my interview to next week?", time: "Sun" },
    { id: "m2", from: "me", text: "Yes — I'll request Tuesday or Wednesday and confirm once the slot is locked.", time: "Sun" },
  ],
  p10: [
    { id: "m1", from: "them", text: "Passport renewal is done, sending the new scan.", time: "Sat" },
    { id: "m2", from: "me", text: "Perfect, I've replaced the old scan in your vault.", time: "Sat" },
  ],
};

export const countries = [
  { flag: "🇦🇺", name: "Australia", region: "Oceania", types: "Visitor · Student · Skilled", apps: 84 },
  { flag: "🇷🇸", name: "Serbia", region: "Europe", types: "Visitor · Business", apps: 62 },
  { flag: "🇷🇺", name: "Russia", region: "Europe", types: "Business · Tourist", apps: 51 },
  { flag: "🇹🇷", name: "Türkiye", region: "Europe / Asia", types: "Tourist · Family", apps: 47 },
  { flag: "🇨🇦", name: "Canada", region: "North America", types: "Visitor · Study permit", apps: 39 },
  { flag: "🇬🇧", name: "United Kingdom", region: "Europe", types: "Student · Visitor", apps: 35 },
  { flag: "🇮🇹", name: "Italy", region: "Europe (Schengen)", types: "Schengen C · D", apps: 28 },
  { flag: "🇯🇵", name: "Japan", region: "Asia", types: "Tourist · Business", apps: 21 },
];

export const reportSeries: Record<
  string,
  { pts: number[]; labels: string[]; delta: string; caption: string; stats: [string, string][] }
> = {
  "7D": {
    pts: [42, 48, 39, 58, 52, 66, 74],
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    delta: "+74",
    caption: "new enquiries this week",
    stats: [
      ["74", "Enquiries"],
      ["31", "Consults"],
      ["12", "Filed"],
      ["82%", "Reply rate"],
    ],
  },
  "30D": {
    pts: [30, 38, 34, 46, 42, 55, 51, 62, 58, 70, 66, 78],
    labels: ["W1", "W2", "W3", "W4"],
    delta: "+312",
    caption: "new enquiries this month",
    stats: [
      ["312", "Enquiries"],
      ["148", "Consults"],
      ["59", "Filed"],
      ["87%", "Reply rate"],
    ],
  },
  "3M": {
    pts: [28, 36, 32, 44, 40, 52, 48, 60, 56, 68, 72, 84],
    labels: ["Sep", "Oct", "Nov"],
    delta: "+848",
    caption: "new enquiries in 3 months",
    stats: [
      ["848", "Enquiries"],
      ["402", "Consults"],
      ["156", "Filed"],
      ["89%", "Reply rate"],
    ],
  },
  "1Y": {
    pts: [22, 30, 27, 38, 46, 42, 55, 62, 58, 71, 79, 88],
    labels: ["Q1", "Q2", "Q3", "Q4"],
    delta: "+3,240",
    caption: "new enquiries this year",
    stats: [
      ["3,240", "Enquiries"],
      ["1,486", "Consults"],
      ["512", "Filed"],
      ["91%", "Reply rate"],
    ],
  },
};

export const activities: { icon: "check" | "file" | "chat" | "plane"; title: string; meta: string; time: string }[] = [
  { icon: "check", title: "Daniel Osei approved", meta: "United Kingdom · Student visa", time: "2h ago" },
  { icon: "file", title: "Marco Petrović uploaded insurance", meta: "Serbia · 7 of 7 documents", time: "3h ago" },
  { icon: "chat", title: "3 new WhatsApp threads", meta: "Unassigned · needs triage", time: "5h ago" },
  { icon: "plane", title: "Nadia Haddad interview moved", meta: "France · rescheduled to Tue", time: "Yesterday" },
];

export const seedAutomations = [
  { id: "a1", title: "Auto reply — WhatsApp welcome", sub: "Answers first messages in under 30 seconds", icon: "chat", on: true, runs: 128 },
  { id: "a2", title: "Case status update", sub: "Notifies the client when the status changes", icon: "check", on: true, runs: 74 },
  { id: "a3", title: "Follow-up reminder", sub: "Reminds the caseworker after 3 quiet days", icon: "calendar", on: false, runs: 0 },
  { id: "a4", title: "Document checklist", sub: "Flags missing items before submission", icon: "file", on: true, runs: 96 },
];

/* ------------------------------------------------------------------ */

export function timeLabel(d = new Date()) {
  const h = d.getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export function dateLabel(d = new Date()) {
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

export function clockLabel(d = new Date()) {
  return d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
}

export function statusTone(s: Status) {
  switch (s) {
    case "Approved":
      return "green" as const;
    case "Submitted":
      return "blue" as const;
    case "In review":
      return "violet" as const;
    case "Action needed":
      return "amber" as const;
    default:
      return "slate" as const;
  }
}

/* ------------------------------------------------------------------ */
/* Billing, appointments and scheduling helpers                        */
/* ------------------------------------------------------------------ */

export type Invoice = { amount: number; status: "Paid" | "Due"; issued: string };

export const seedInvoices: Record<string, Invoice> = {
  p1: { amount: 480, status: "Due", issued: "Mar 4" },
  p2: { amount: 620, status: "Paid", issued: "Feb 18" },
  p3: { amount: 350, status: "Due", issued: "Nov 2" },
  p5: { amount: 890, status: "Paid", issued: "Jan 12" },
  p6: { amount: 540, status: "Due", issued: "Oct 28" },
  p7: { amount: 420, status: "Paid", issued: "Sep 30" },
  p9: { amount: 760, status: "Paid", issued: "Jul 21" },
  p10: { amount: 300, status: "Paid", issued: "Jun 9" },
};

export const SLOTS = ["09:30", "10:15", "11:00", "12:30", "14:00", "15:45", "16:30"];

export function nextDays(n = 7) {
  const base = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    return {
      iso: d.toISOString().slice(0, 10),
      weekday: d.toLocaleDateString("en-GB", { weekday: "short" }),
      day: String(d.getDate()),
      month: d.toLocaleDateString("en-GB", { month: "short" }),
      label: i === 0 ? "Today" : i === 1 ? "Tmrw" : d.toLocaleDateString("en-GB", { weekday: "short" }),
    };
  });
}

export function money(n: number) {
  return `$${n.toLocaleString("en-US")}`;
}

export function prettyDate(iso: string) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}
