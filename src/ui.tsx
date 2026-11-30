import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue } from "motion/react";
import { Check, X, type LucideIcon } from "lucide-react";

/* ---------- haptics ---------- */
export function haptic(ms = 8) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(ms);
  } catch {
    /* no-op */
  }
}

/* ---------- persistence ---------- */
export function usePersist<T>(key: string, initial: T) {
  const full = `firstfly:${key}`;
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(full);
      if (raw != null) return JSON.parse(raw) as T;
    } catch {
      /* ignore */
    }
    return initial;
  });
  useEffect(() => {
    try {
      localStorage.setItem(full, JSON.stringify(value));
    } catch {
      /* quota */
    }
  }, [full, value]);
  return [value, setValue] as const;
}

/* ---------- media query ---------- */
export function useMedia(query: string) {
  const [match, setMatch] = useState(() => (typeof window === "undefined" ? false : window.matchMedia(query).matches));
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return match;
}

/* ---------- surfaces ---------- */
export function Glass({
  children,
  className = "",
  style,
  ...rest
}: { children: ReactNode; className?: string; style?: CSSProperties } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`glass ${className}`} style={style} {...rest}>
      {children}
    </div>
  );
}

export function Card({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={`card ${className}`} style={style}>{children}</div>;
}

/** iOS grouped inset list. */
export function Group({
  children,
  header,
  footer,
  className = "",
}: {
  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <section className="group">
      {header && <div className="groupHeader">{header}</div>}
      <div className={`card list ${className}`}>{children}</div>
      {footer && <div className="groupFooter">{footer}</div>}
    </section>
  );
}

/* ---------- section title (second level, inside content) ---------- */
export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="sectionTitle">
      <h3>{children}</h3>
      {right}
    </div>
  );
}

/* ---------- avatar ---------- */
export function Avatar({ initials, bg = "#DCE8FF", size = 40 }: { initials: string; bg?: string; size?: number }) {
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        background: `linear-gradient(160deg, ${bg}, ${bg}dd)`,
        fontSize: Math.max(11, size * 0.36),
      }}
    >
      {initials}
    </span>
  );
}

/* ---------- badge ---------- */
const tones: Record<string, string> = {
  green: "badge-green",
  blue: "badge-blue",
  violet: "badge-violet",
  amber: "badge-amber",
  slate: "badge-slate",
  red: "badge-red",
};

export function Badge({ children, tone = "slate", dot = true }: { children: ReactNode; tone?: keyof typeof tones; dot?: boolean }) {
  return (
    <span className={`badge ${tones[tone] ?? "badge-slate"}`}>
      {dot && <i />}
      {children}
    </span>
  );
}

/* ---------- switch ---------- */
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      className={`switch ${on ? "enabled" : ""}`}
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        haptic(12);
        onChange(!on);
      }}
    >
      <i />
    </button>
  );
}

/* ---------- ios nav icon button ---------- */
export function NavIcon({
  icon: Icon,
  onClick,
  label,
  tint,
  badge,
}: {
  icon: LucideIcon;
  onClick: () => void;
  label: string;
  tint?: boolean;
  badge?: boolean;
}) {
  return (
    <button className={`navIcon ${tint ? "tint" : ""}`} aria-label={label} onClick={onClick}>
      <Icon size={22} strokeWidth={1.9} />
      {badge && <i className="navDot" />}
    </button>
  );
}

/* ---------- bottom sheet (with detents) ---------- */
export function Sheet({
  open,
  onClose,
  children,
  title,
  detent = "large",
  hideClose,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  detent?: "medium" | "large";
  hideClose?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className={`sheet ${detent}`}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "103%" }}
            transition={{ type: "spring", damping: 32, stiffness: 320, mass: 0.9 }}
            onClick={(e) => e.stopPropagation()}
            drag="y"
            dragDirectionLock
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.55 }}
            onDragEnd={(_, info) => info.offset.y > 110 && onClose()}
          >
            <div className="grabberWrap"><div className="grabber" /></div>
            {(title || !hideClose) && (
              <div className="sheetHead">
                {title ? <h3>{title}</h3> : <span />}
                {!hideClose && (
                  <button className="sheetClose" onClick={onClose} aria-label="Close">
                    <X size={15} strokeWidth={2.6} />
                  </button>
                )}
              </div>
            )}
            <div className="sheetBody">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- ios action sheet ---------- */
export type SheetAction = { label: string; icon?: LucideIcon; destructive?: boolean; onClick: () => void; sub?: string };

export function ActionSheet({
  open,
  onClose,
  title,
  message,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  actions: SheetAction[];
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="scrim actionScrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className="actionSheet"
            initial={{ y: 260, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 260, opacity: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 340 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="actionGroup">
              {(title || message) && (
                <div className="actionHead">
                  {title && <b>{title}</b>}
                  {message && <small>{message}</small>}
                </div>
              )}
              {actions.map((a) => (
                <button
                  key={a.label}
                  className={`actionRow ${a.destructive ? "destructive" : ""}`}
                  onClick={() => {
                    haptic(10);
                    a.onClick();
                  }}
                >
                  {a.icon && <a.icon size={20} strokeWidth={1.9} />}
                  <span>
                    {a.label}
                    {a.sub && <small>{a.sub}</small>}
                  </span>
                </button>
              ))}
            </div>
            <button className="actionCancel" onClick={onClose}>
              Cancel
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- ios context menu ---------- */
export function ContextMenu({
  open,
  anchor,
  items,
  onClose,
  title,
}: {
  open: boolean;
  anchor: DOMRect | null;
  items: SheetAction[];
  onClose: () => void;
  title?: string;
}) {
  const [pos, setPos] = useState({ left: 16, top: 200 });
  const scrimRef = useRef<HTMLDivElement>(null);
  const W = 244;

  useLayoutEffect(() => {
    if (!open || !anchor) return;
    const box = scrimRef.current?.getBoundingClientRect();
    if (!box) return;
    const menuH = items.length * 44 + (title ? 32 : 0) + 10;
    const left = Math.min(Math.max(anchor.left - box.left, 12), box.width - W - 12);
    let top = anchor.bottom - box.top + 8;
    if (top + menuH > box.height - 26) top = Math.max(56, anchor.top - box.top - menuH - 8);
    setPos({ left, top });
  }, [open, anchor, items.length, title]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div ref={scrimRef} className="ctxScrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className="ctxMenu"
            style={{ left: pos.left, top: pos.top, width: W }}
            initial={{ opacity: 0, scale: 0.86 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ type: "spring", stiffness: 500, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
          >
            {title && <div className="ctxTitle">{title}</div>}
            {items.map((a) => (
              <button
                key={a.label}
                className={`ctxRow ${a.destructive ? "destructive" : ""}`}
                onClick={() => {
                  haptic(10);
                  a.onClick();
                }}
              >
                {a.icon && <a.icon size={18} strokeWidth={1.9} />}
                <span>{a.label}</span>
                {a.sub && <em>{a.sub}</em>}
              </button>
            ))}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- swipeable row ---------- */
export function SwipeRow({
  children,
  actions,
  onTap,
  onLongPress,
  className = "",
}: {
  children: ReactNode;
  actions: SheetAction[];
  onTap?: () => void;
  onLongPress?: (rect: DOMRect) => void;
  className?: string;
}) {
  const ACTION_W = actions.length * 76;
  const x = useMotionValue(0);
  const [open, setOpen] = useState(false);
  const timer = useRef<number | null>(null);
  const moved = useRef(false);

  useEffect(() => {
    const controls = animate(x, open ? -ACTION_W : 0, { type: "spring", stiffness: 420, damping: 38 });
    return () => controls.stop();
  }, [open, ACTION_W, x]);

  const startPress = (e: React.PointerEvent) => {
    moved.current = false;
    if (!onLongPress) return;
    const el = e.currentTarget as HTMLElement;
    timer.current = window.setTimeout(() => {
      if (moved.current) return;
      haptic(14);
      onLongPress(el.getBoundingClientRect());
    }, 480);
  };
  const endPress = () => {
    if (timer.current) window.clearTimeout(timer.current);
  };

  return (
    <div className={`swipeWrap ${className}`}>
      <div className="swipeActions" style={{ width: ACTION_W }}>
        {actions.map((a) => (
          <button
            key={a.label}
            className={`swipeAction ${a.destructive ? "destructive" : ""}`}
            onClick={() => {
              haptic(10);
              setOpen(false);
              a.onClick();
            }}
          >
            {a.icon && <a.icon size={19} strokeWidth={1.9} />}
            <span>{a.label}</span>
          </button>
        ))}
      </div>
      <motion.div
        className="swipeContent"
        style={{ x }}
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: -ACTION_W, right: 0 }}
        dragElastic={0.1}
        onDragStart={() => {
          moved.current = true;
          endPress();
        }}
        onDragEnd={(_, info) => setOpen(info.offset.x < -ACTION_W * 0.35 || (open && info.offset.x > -20))}
        onPointerDown={startPress}
        onPointerUp={endPress}
        onPointerCancel={endPress}
        onClick={() => {
          if (moved.current) {
            if (open) setOpen(false);
            return;
          }
          if (open) {
            setOpen(false);
            return;
          }
          onTap?.();
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/* ---------- progress ring ---------- */
export function Ring({ value, size = 44, stroke = 4, label }: { value: number; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.14} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (c * Math.min(100, Math.max(0, value))) / 100 }}
          transition={{ duration: 0.7, ease: [0.2, 0.9, 0.2, 1] }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <b>{label ?? `${Math.round(value)}%`}</b>
    </div>
  );
}

/* ---------- toast ---------- */
export type ToastMsg = { id: number; text: string; tone?: "ok" | "info" };

export function useToast() {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const push = useCallback((text: string, tone: "ok" | "info" = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-1), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2400);
  }, []);
  const view = (
    <div className="toastwrap">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            className={`toast ${t.tone === "info" ? "info" : ""}`}
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 460, damping: 32 }}
          >
            <Check size={14} strokeWidth={3} />
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
  return { push, view };
}

/* ---------------------------------------------------------------- flags
   Country flags as inline SVG. Emoji flags are unavailable on many
   platforms (Windows, headless Chrome), so we draw them instead.        */
const FLAG_CODES: Record<string, string> = {
  "🇦🇺": "AU", "🇷🇸": "RS", "🇷🇺": "RU", "🇹🇷": "TR", "🇬🇧": "GB",
  "🇨🇦": "CA", "🇮🇹": "IT", "🇦🇪": "AE", "🇫🇷": "FR", "🇯🇵": "JP",
};

const UnionJack = () => (
  <>
    <rect width="24" height="16" fill="#012169" />
    <path d="M0 0 L24 16 M24 0 L0 16" stroke="#fff" strokeWidth="3.6" />
    <path d="M0 0 L24 16 M24 0 L0 16" stroke="#C8102E" strokeWidth="1.7" />
    <path d="M12 0 V16 M0 8 H24" stroke="#fff" strokeWidth="5.4" />
    <path d="M12 0 V16 M0 8 H24" stroke="#C8102E" strokeWidth="3.1" />
  </>
);

export function Flag({ e, w = 20 }: { e: string; w?: number }) {
  const code = FLAG_CODES[e] ?? e;
  const h = (w * 2) / 3;
  let art: ReactNode = null;
  switch (code) {
    case "AU":
      art = (
        <>
          <rect width="24" height="16" fill="#012169" />
          <g transform="scale(0.5)">
            <rect width="24" height="16" fill="#012169" />
            <path d="M0 0 L24 16 M24 0 L0 16" stroke="#fff" strokeWidth="3.6" />
            <path d="M12 0 V16 M0 8 H24" stroke="#fff" strokeWidth="5.4" />
            <path d="M12 0 V16 M0 8 H24" stroke="#C8102E" strokeWidth="3.1" />
          </g>
          {[[17, 4.4], [20, 8], [16.6, 11.4], [13.2, 7.6], [15.8, 1.8]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.05" fill="#fff" />
          ))}
        </>
      );
      break;
    case "GB":
      art = <UnionJack />;
      break;
    case "RS":
      art = (
        <>
          <rect width="24" height="5.34" fill="#C6363C" />
          <rect y="5.34" width="24" height="5.34" fill="#0C4076" />
          <rect y="10.68" width="24" height="5.32" fill="#fff" />
        </>
      );
      break;
    case "RU":
      art = (
        <>
          <rect width="24" height="5.34" fill="#fff" />
          <rect y="5.34" width="24" height="5.34" fill="#0039A6" />
          <rect y="10.68" width="24" height="5.32" fill="#D52B1E" />
        </>
      );
      break;
    case "TR":
      art = (
        <>
          <rect width="24" height="16" fill="#E30A17" />
          <circle cx="9.4" cy="8" r="4" fill="#fff" />
          <circle cx="10.9" cy="8" r="3.2" fill="#E30A17" />
          <path d="M16.4 8 L14.6 8.62 L15.3 6.7 L13.9 5.3 L15.9 5.26 L16.4 3.3 L16.9 5.26 L18.9 5.3 L17.5 6.7 L18.2 8.62 Z" fill="#fff" />
        </>
      );
      break;
    case "CA":
      art = (
        <>
          <rect width="24" height="16" fill="#fff" />
          <rect width="6" height="16" fill="#D52B1E" />
          <rect x="18" width="6" height="16" fill="#D52B1E" />
          <path d="M12 3.4 L13.1 5.8 L14.6 5.1 L14.1 6.9 L15.9 7.1 L14.4 8.2 L15.2 9.6 L13.2 9.3 L12.9 12.4 L11.4 12.4 L11.1 9.3 L9.1 9.6 L9.9 8.2 L8.4 7.1 L10.2 6.9 L9.7 5.1 L11.2 5.8 Z" fill="#D52B1E" />
        </>
      );
      break;
    case "IT":
      art = (
        <>
          <rect width="8" height="16" fill="#008C45" />
          <rect x="8" width="8" height="16" fill="#fff" />
          <rect x="16" width="8" height="16" fill="#CD212A" />
        </>
      );
      break;
    case "FR":
      art = (
        <>
          <rect width="8" height="16" fill="#0055A4" />
          <rect x="8" width="8" height="16" fill="#fff" />
          <rect x="16" width="8" height="16" fill="#EF4135" />
        </>
      );
      break;
    case "AE":
      art = (
        <>
          <rect width="24" height="5.34" fill="#00732F" />
          <rect y="5.34" width="24" height="5.34" fill="#fff" />
          <rect y="10.68" width="24" height="5.32" fill="#000" />
          <rect width="6.5" height="16" fill="#FF0000" />
        </>
      );
      break;
    case "JP":
      art = (
        <>
          <rect width="24" height="16" fill="#fff" />
          <circle cx="12" cy="8" r="4.1" fill="#BC002D" />
        </>
      );
      break;
    default:
      art = (
        <>
          <rect width="24" height="16" fill="#d8dbe2" />
          <circle cx="12" cy="8" r="4" fill="none" stroke="#8a90a0" strokeWidth="1.3" />
          <path d="M8 8 H16 M12 4 V12" stroke="#8a90a0" strokeWidth="1.1" />
        </>
      );
  }
  return (
    <span className="flagBox" style={{ width: w, height: h }}>
      <svg viewBox="0 0 24 16" width={w} height={h} shapeRendering="geometricPrecision">
        {art}
      </svg>
    </span>
  );
}
