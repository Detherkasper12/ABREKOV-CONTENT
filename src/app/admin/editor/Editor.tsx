"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  changedPaths,
  getAt,
  groupFor,
  labelOf,
  setAt,
  type Field,
} from "@/lib/edit-fields";
import { PALETTES, SCENE_TEMPLATES, type PaletteKey } from "@/lib/home-schema";
import type { SiteSettings } from "@/lib/settings-schema";
import { saveSettings } from "../actions";

// The visual editor: every page of the site lies on one canvas as a live frame. Click any text on a
// page to edit it in the panel; the page updates while you type. Changes stay a draft (kept in this
// browser) until "פרסום" publishes them to the site.

type Page = { path: string; label: string };
const PAGES: Page[] = [
  { path: "/", label: "דף הבית" },
  { path: "/resources", label: "מדריכים" },
  { path: "/courses", label: "קורסים" },
  { path: "/agents", label: "קורס סוכנים" },
  { path: "/video-editing", label: "קורס עריכת וידאו" },
  { path: "/learn", label: "ללמוד עוד" },
  { path: "/about", label: "עליי" },
];
const DEV = {
  desktop: { w: 1440, h: 900, cols: 3, gap: 160 },
  phone: { w: 390, h: 844, cols: 7, gap: 90 },
} as const;
type Device = keyof typeof DEV;
const DRAFT = "abk-editor-draft";

const INJECT = `
[data-edit]{cursor:pointer!important}
[data-edit]:hover{outline:2px dashed #2f8cff!important;outline-offset:3px}
[data-edit].abk-sel{outline:3px solid #2f8cff!important;outline-offset:3px}
.dock,.skiplink{display:none!important}
`;

export function Editor({ initial }: { initial: SiteSettings }) {
  const [base, setBase] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [hist, setHist] = useState<{
    past: SiteSettings[];
    future: SiteSettings[];
  }>({ past: [], future: [] });
  const [device, setDevice] = useState<Device>("desktop");
  const [page, setPage] = useState("/");
  const [sel, setSel] = useState<string | null>(null);
  const [view, setView] = useState({ x: 80, y: 80, z: 0.22 });
  const [tool, setTool] = useState<"select" | "hand">("select");
  const [restore, setRestore] = useState<SiteSettings | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [layers, setLayers] = useState<string[]>([]);
  const [reload, setReload] = useState(0);
  // The frames mount on the client only, so their load events always reach the editor.
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- one switch after mount
  useEffect(() => setMounted(true), []);
  const frames = useRef(new Map<string, HTMLIFrameElement>());
  const canvas = useRef<HTMLDivElement>(null);
  const draftRef = useRef(draft);
  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  const changes = useMemo(() => changedPaths(base, draft), [base, draft]);

  // A draft left in this browser comes back on the next visit, if it still differs from the site.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT);
      if (raw) {
        const d = JSON.parse(raw) as SiteSettings;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
        if (changedPaths(initial, d).length) setRestore(d);
      }
    } catch {}
  }, [initial]);
  useEffect(() => {
    try {
      if (changes.length) localStorage.setItem(DRAFT, JSON.stringify(draft));
      else localStorage.removeItem(DRAFT);
    } catch {}
  }, [draft, changes.length]);

  const D = DEV[device];
  // Right to left, like the site: the first page sits at the top right.
  const pos = (i: number) => ({
    x: (Math.min(D.cols, PAGES.length) - 1 - (i % D.cols)) * (D.w + D.gap),
    y: Math.floor(i / D.cols) * (D.h + D.gap + 60),
  });

  const zoomAt = (cx: number, cy: number, dy: number) => {
    const r = canvas.current!.getBoundingClientRect();
    setView((v) => {
      const z = Math.min(2, Math.max(0.05, v.z * Math.exp(-dy * 0.0015)));
      const px = cx - r.left,
        py = cy - r.top;
      return {
        z,
        x: px - ((px - v.x) * z) / v.z,
        y: py - ((py - v.y) * z) / v.z,
      };
    });
  };
  const collectLayers = () => {
    const doc = frames.current.get(page)?.contentDocument;
    if (!doc) return setLayers([]);
    setLayers([
      ...new Set(
        [...doc.querySelectorAll<HTMLElement>("[data-edit]")].map(
          (el) => el.dataset.edit!,
        ),
      ),
    ]);
  };
  // ---------- the pages inside the frames ----------
  const paintLive = useCallback((doc: Document, s: SiteSettings) => {
    doc
      .querySelectorAll<HTMLElement>("[data-edit][data-live]")
      .forEach((el) => {
        const v = getAt(s, el.dataset.edit!);
        if (typeof v === "string" && el.textContent !== v) el.textContent = v;
      });
  }, []);

  const wire = useCallback(
    (path: string, f: HTMLIFrameElement) => {
      const doc = f.contentDocument;
      if (!doc || doc.documentElement.dataset.abk) return;
      doc.documentElement.dataset.abk = "1";
      const st = doc.createElement("style");
      st.textContent = INJECT;
      doc.head.appendChild(st);
      // Clicks pick an element instead of following links; ctrl/cmd + wheel zooms the canvas.
      doc.addEventListener(
        "click",
        (e) => {
          const t = e.target as Element;
          const hit = t.closest<HTMLElement>("[data-edit]");
          if (t.closest("a,button,summary") || hit) e.preventDefault();
          if (hit) {
            e.stopPropagation();
            setPage(path);
            setSel(hit.dataset.edit!);
          }
        },
        true,
      );
      doc.addEventListener("submit", (e) => e.preventDefault(), true);
      doc.addEventListener(
        "wheel",
        (e) => {
          if (!(e.ctrlKey || e.metaKey)) return;
          e.preventDefault();
          const r = f.getBoundingClientRect(),
            k = r.width / f.offsetWidth;
          zoomAt(r.left + e.clientX * k, r.top + e.clientY * k, e.deltaY);
        },
        { passive: false },
      );
      paintLive(doc, draftRef.current);
      if (path === page) collectLayers();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- zoomAt and collectLayers read refs and state setters only
    [paintLive, page],
  );

  // Every change shows in every frame at once.
  useEffect(() => {
    frames.current.forEach(
      (f) => f.contentDocument && paintLive(f.contentDocument, draft),
    );
  }, [draft, paintLive]);

  // The selected element is outlined in its frame.
  useEffect(() => {
    frames.current.forEach((f) => {
      const doc = f.contentDocument;
      if (!doc) return;
      doc
        .querySelectorAll(".abk-sel")
        .forEach((el) => el.classList.remove("abk-sel"));
      if (sel)
        doc
          .querySelectorAll(`[data-edit="${CSS.escape(sel)}"]`)
          .forEach((el) => el.classList.add("abk-sel"));
    });
  }, [sel, reload]);

   
   
  useEffect(collectLayers, [page, device, reload]);

  // ---------- canvas: pan and zoom ----------
  const fit = useCallback(
    (path?: string) => {
      const el = canvas.current;
      if (!el) return;
      const W = el.clientWidth,
        H = el.clientHeight;
      if (path) {
        const p = pos(PAGES.findIndex((x) => x.path === path));
        const z = Math.min((W - 120) / D.w, (H - 140) / (D.h + 40));
        setView({ z, x: (W - D.w * z) / 2 - p.x * z, y: 70 - p.y * z });
      } else {
        const rows = Math.ceil(PAGES.length / D.cols),
          cols = Math.min(D.cols, PAGES.length);
        const tw = cols * D.w + (cols - 1) * D.gap,
          th = rows * (D.h + D.gap + 60);
        const z = Math.min((W - 120) / tw, (H - 120) / th);
        setView({ z, x: (W - tw * z) / 2, y: 70 });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pos depends only on the device
    [device],
  );
  useEffect(() => fit(), [fit]);

  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(
    null,
  );
  const [space, setSpace] = useState(false);
  const panning = tool === "hand" || space;

  // ---------- editing ----------
  const change = (path: string, value: unknown) => {
    setHist((h) => ({
      past: [...h.past.slice(-99), draftRef.current],
      future: [],
    }));
    setDraft((d) => setAt(d, path, value));
  };
  const undo = useCallback(() => {
    setHist((h) => {
      if (!h.past.length) return h;
      const prev = h.past[h.past.length - 1];
      setDraft(prev);
      return {
        past: h.past.slice(0, -1),
        future: [draftRef.current, ...h.future],
      };
    });
  }, []);
  const redo = useCallback(() => {
    setHist((h) => {
      if (!h.future.length) return h;
      setDraft(h.future[0]);
      return { past: [...h.past, draftRef.current], future: h.future.slice(1) };
    });
  }, []);

  const publish = async () => {
    setBusy(true);
    setMsg(null);
    const res = await saveSettings(draftRef.current);
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: res.error });
    setBase(draftRef.current);
    setMsg({ ok: true, text: "פורסם. האתר מעודכן." });
    try {
      localStorage.removeItem(DRAFT);
    } catch {}
    setReload((r) => r + 1);
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const typing = (e.target as Element)?.closest?.("input,textarea");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if (typing) return;
      if (e.code === "Space") {
        setSpace(true);
        e.preventDefault();
      }
      if (e.key === "v" || e.key === "V") setTool("select");
      if (e.key === "h" || e.key === "H") setTool("hand");
      if (e.key === "Escape") setSel(null);
      if (e.shiftKey && e.key === "!") fit();
      if (e.shiftKey && e.key === "@") fit(page);
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpace(false);
    };
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
    };
  }, [undo, redo, fit, page]);

  const group = sel ? groupFor(sel, draft) : null;
  const curPage = PAGES.find((p) => p.path === page)!;

  return (
    <div className="ed" dir="rtl">
      <header className="ed-top">
        <b className="ed-logo">
          abrekov <span>· editor</span>
        </b>
        <div className="ed-tools" role="toolbar" aria-label="כלים">
          <button
            aria-pressed={tool === "select"}
            onClick={() => setTool("select")}
            title="בחירה (V)"
          >
            ↖
          </button>
          <button
            aria-pressed={tool === "hand"}
            onClick={() => setTool("hand")}
            title="יד (H, או רווח + גרירה)"
          >
            ✋
          </button>
        </div>
        <span className="ed-where">
          {curPage.label}
          {group ? ` · ${group.title}` : ""}
        </span>
        <div className="ed-seg" role="group" aria-label="מכשיר">
          <button
            aria-pressed={device === "desktop"}
            onClick={() => setDevice("desktop")}
          >
            מחשב
          </button>
          <button
            aria-pressed={device === "phone"}
            onClick={() => setDevice("phone")}
          >
            טלפון
          </button>
        </div>
        <span className="ed-state" role="status">
          {msg ? (
            <span className={msg.ok ? "ok" : "err"}>{msg.text}</span>
          ) : changes.length ? (
            `${changes.length} שינויים בטיוטה`
          ) : (
            "הכל מפורסם"
          )}
        </span>
        <a className="ed-btn" href={page} target="_blank" rel="noreferrer">
          תצוגה ↗
        </a>
        <button
          className="ed-btn pub"
          onClick={publish}
          disabled={busy || !changes.length}
        >
          {busy ? "מפרסם…" : "פרסום"}
        </button>
      </header>

      {restore && (
        <div className="ed-restore" role="alert">
          נשארה טיוטה שלא פורסמה ({changedPaths(base, restore).length} שינויים).
          <button
            onClick={() => {
              setDraft(restore);
              setRestore(null);
            }}
          >
            לשחזר
          </button>
          <button
            onClick={() => {
              setRestore(null);
              try {
                localStorage.removeItem(DRAFT);
              } catch {}
            }}
          >
            למחוק
          </button>
        </div>
      )}

      <aside className="ed-left">
        <section>
          <h2>
            עמודים <span>{PAGES.length}</span>
          </h2>
          {PAGES.map((p) => (
            <button
              key={p.path}
              className="ed-row"
              aria-current={p.path === page}
              onClick={() => {
                setPage(p.path);
                setSel(null);
                fit(p.path);
              }}
            >
              ▣ {p.label}
            </button>
          ))}
        </section>
        <section>
          <h2>שכבות בעמוד</h2>
          {layers.length === 0 && (
            <p className="ed-mu">אין כאן טקסטים לעריכה.</p>
          )}
          {layers.map((l) => (
            <button
              key={l}
              className="ed-row sub"
              aria-current={l === sel}
              onClick={() => {
                setSel(l);
                frames.current
                  .get(page)
                  ?.contentDocument?.querySelector(
                    `[data-edit="${CSS.escape(l)}"]`,
                  )
                  ?.scrollIntoView({ block: "center", behavior: "smooth" });
              }}
            >
              {labelOf(l, draft)}
            </button>
          ))}
        </section>
        <section>
          <h2>בכל האתר</h2>
          <button
            className="ed-row"
            aria-current={sel === "ui.nav"}
            onClick={() => setSel("ui.nav")}
          >
            ≡ תפריט וקישורים
          </button>
          {(
            Object.keys(draft.courses) as (keyof SiteSettings["courses"])[]
          ).map((k) => (
            <button
              key={k}
              className="ed-row"
              aria-current={sel === `courses.${k}`}
              onClick={() => setSel(`courses.${k}`)}
            >
              ◆ {draft.courses[k].name}
            </button>
          ))}
          <a className="ed-row" href="/admin">
            ✎ המדריכים עצמם
          </a>
          <a className="ed-row" href="/admin/settings">
            ⚙ שאר ההגדרות
          </a>
        </section>
      </aside>

      <main
        ref={canvas}
        className={`ed-canvas${panning ? " pan" : ""}`}
        onWheel={(e) => {
          if (e.ctrlKey || e.metaKey) zoomAt(e.clientX, e.clientY, e.deltaY);
          else setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
        }}
        onPointerDown={(e) => {
          if (!panning && e.target !== e.currentTarget) return;
          drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
          e.currentTarget.setPointerCapture(e.pointerId);
          if (e.target === e.currentTarget && !panning) setSel(null);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d)
            setView((v) => ({
              ...v,
              x: d.vx + e.clientX - d.x,
              y: d.vy + e.clientY - d.y,
            }));
        }}
        onPointerUp={() => (drag.current = null)}
      >
        <div
          className="ed-world"
          style={{
            transform: `translate(${view.x}px,${view.y}px) scale(${view.z})`,
          }}
        >
          {PAGES.map((p, i) => {
            const at = pos(i);
            return (
              <div
                key={p.path}
                className="ed-frame"
                style={{ left: at.x, top: at.y, width: D.w }}
                data-cur={p.path === page}
              >
                <button
                  className="ed-flabel"
                  style={{ fontSize: 14 / view.z }}
                  onClick={() => {
                    setPage(p.path);
                    fit(p.path);
                  }}
                >
                  {p.label}
                </button>
                {mounted && (
                  <iframe
                    key={`${device}-${reload}`}
                    ref={(f) => {
                      if (f) frames.current.set(p.path, f);
                      else frames.current.delete(p.path);
                    }}
                    src={p.path}
                    title={p.label}
                    width={D.w}
                    height={D.h}
                    style={{ pointerEvents: panning ? "none" : "auto" }}
                    onLoad={(e) => wire(p.path, e.currentTarget)}
                  />
                )}
              </div>
            );
          })}
        </div>
        <div className="ed-zoom">
          <button onClick={() => fit()} title="כל העמודים (Shift+1)">
            הכל
          </button>
          <button onClick={() => fit(page)} title="העמוד הנבחר (Shift+2)">
            עמוד
          </button>
          <span>{Math.round(view.z * 100)}%</span>
        </div>
        <p className="ed-hint">
          לחיצה על טקסט: עורכים אותו · גלגלת: תזוזה · Ctrl/⌘ + גלגלת: זום · רווח
          + גרירה: הזזה · ⌘Z: ביטול
        </p>
      </main>

      <aside className="ed-right">
        {group ? (
          <section>
            <h2>{group.title}</h2>
            {group.note && (
              <button className="ed-link" onClick={() => setSel(group.note!)}>
                כל השדות של{" "}
                {
                  draft.courses[
                    group.note.split(".")[1] as keyof SiteSettings["courses"]
                  ]?.name
                }{" "}
                ←
              </button>
            )}
            {group.fields.map((f) => (
              <FieldEditor
                key={f.path}
                f={f}
                value={getAt(draft, f.path)}
                changed={changes.includes(f.path)}
                onChange={(v) => change(f.path, v)}
              />
            ))}
          </section>
        ) : (
          <section>
            <h2>{curPage.label}</h2>
            <p className="ed-mu">
              כתובת:{" "}
              <span className="ltr">
                abrekov4u.com{page === "/" ? "" : page}
              </span>
            </p>
            <p className="ed-mu">
              לחץ על כל טקסט בעמוד כדי לערוך אותו. סצנות, קורסים והפתיח נבחרים
              כבלוק שלם.
            </p>
          </section>
        )}
        <section>
          <h2>
            שינויים שלא פורסמו <span>{changes.length}</span>
          </h2>
          {changes.length === 0 && (
            <p className="ed-mu">אין. כל מה שבאתר מעודכן.</p>
          )}
          {changes.slice(0, 30).map((c) => (
            <button
              key={c}
              className="ed-row sub"
              onClick={() => setSel(c.match(/^home\.scenes#[^.]+/)?.[0] ?? c)}
            >
              ✎ {labelOf(c, draft)}
            </button>
          ))}
          {changes.length > 0 && (
            <div className="ed-acts">
              <button onClick={undo} disabled={!hist.past.length}>
                ↶ ביטול
              </button>
              <button onClick={redo} disabled={!hist.future.length}>
                ↷ חזרה
              </button>
              <button
                onClick={() => {
                  setHist((h) => ({
                    past: [...h.past, draftRef.current],
                    future: [],
                  }));
                  setDraft(base);
                }}
              >
                זריקת הטיוטה
              </button>
            </div>
          )}
        </section>
      </aside>
    </div>
  );
}

function FieldEditor({
  f,
  value,
  changed,
  onChange,
}: {
  f: Field;
  value: unknown;
  changed: boolean;
  onChange: (v: unknown) => void;
}) {
  const id = `f-${f.path.replace(/[^a-z0-9]/gi, "-")}`;
  const lbl = (
    <span className="ed-lbl">
      {f.label}
      {changed && <i title="שונה, עוד לא פורסם" />}
    </span>
  );
  if (f.kind === "toggle")
    return (
      <label className="ed-f ed-tg" htmlFor={id}>
        {lbl}
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={!!value}
          onChange={(e) => onChange(e.target.checked)}
        />
        {f.hint && <small>{f.hint}</small>}
      </label>
    );
  if (f.kind === "palette")
    return (
      <div className="ed-f">
        {lbl}
        <div className="ed-sw" role="radiogroup" aria-label={f.label}>
          {(Object.keys(PALETTES) as PaletteKey[]).map((k) => (
            <button
              key={k}
              role="radio"
              aria-checked={value === k}
              title={PALETTES[k].label}
              onClick={() => onChange(k)}
              style={{
                background: PALETTES[k].bg,
                boxShadow: `inset 0 0 0 5px ${PALETTES[k].bg}, inset 0 0 0 20px ${PALETTES[k].accent}`,
              }}
            />
          ))}
        </div>
      </div>
    );
  if (f.kind === "template")
    return (
      <label className="ed-f" htmlFor={id}>
        {lbl}
        <select
          id={id}
          value={String(value)}
          onChange={(e) => onChange(e.target.value)}
        >
          {Object.entries(SCENE_TEMPLATES).map(([k, t]) => (
            <option key={k} value={k}>
              {t.label}: {t.hint}
            </option>
          ))}
        </select>
      </label>
    );
  return (
    <label className="ed-f" htmlFor={id}>
      {lbl}
      {f.kind === "area" ? (
        <textarea
          id={id}
          rows={Math.min(
            8,
            Math.max(3, String(value ?? "").split("\n").length + 1),
          )}
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          id={id}
          value={String(value ?? "")}
          dir={f.kind === "url" ? "ltr" : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {f.hint && <small>{f.hint}</small>}
    </label>
  );
}
