"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  changedPaths,
  getAt,
  groupFor,
  labelOf,
  setAt,
  type Field,
  type Lang,
} from "@/lib/edit-fields";
import { PALETTES, SCENE_TEMPLATES, type PaletteKey } from "@/lib/home-schema";
import {
  KIND_LABEL,
  blockLook,
  coreInfo,
  customHtml,
  newBlock,
  resolveBlocks,
  type Block,
  type BlockKind,
  type PageKey,
} from "@/lib/layout";
import type { SiteSettings } from "@/lib/settings-schema";
import { saveSettings } from "../actions";

// The visual editor: every page of the site lies on one canvas as a live frame. Click any text on a
// page to edit it in the panel; the page updates while you type. Changes stay a draft (kept in this
// browser) until "פרסום" publishes them to the site.

type Page = { path: string; key: PageKey; label: Record<Lang, string> };
const PAGES: Page[] = [
  { path: "/", key: "home", label: { ru: "Главная", he: "דף הבית" } },
  { path: "/resources", key: "resources", label: { ru: "Гайды", he: "מדריכים" } },
  { path: "/courses", key: "courses", label: { ru: "Курсы", he: "קורסים" } },
  { path: "/agents", key: "agents", label: { ru: "Курс агентов", he: "קורס סוכנים" } },
  { path: "/video-editing", key: "video-editing", label: { ru: "Курс видеомонтажа", he: "קורס עריכת וידאו" } },
  { path: "/learn", key: "learn", label: { ru: "Узнать больше", he: "ללמוד עוד" } },
  { path: "/about", key: "about", label: { ru: "Обо мне", he: "עליי" } },
];
// Drops settings left at their default, so a block saves only what was changed.
const clean = (b: Block): Block =>
  Object.fromEntries(
    Object.entries(b).filter(
      ([k, v]) => v !== undefined && !(k === "hidden" && v === false) && !((k === "pt" || k === "pb") && v === 0) && !(k === "size" && v === 1) && !(k === "color" && v === ""),
    ),
  ) as Block;
const keyOf = (path: string) => PAGES.find((p) => p.path === path)?.key ?? "home";

// Puts the draft's blocks into a page frame: order, hidden, spacing, size, colour, and the blocks Dima
// added (their markup comes from the same function the site renders with).
function paintBlocks(doc: Document, list: Block[]) {
  const box = doc.querySelector<HTMLElement>("[data-blocks]");
  if (!box) return;
  const ids = new Set(list.map((b) => b.id));
  for (const el of [...box.children] as HTMLElement[]) if (el.dataset.kind !== "core" && !ids.has(el.dataset.block ?? "")) el.remove();
  for (const b of list) {
    let el = box.querySelector<HTMLElement>(`:scope > [data-block="${CSS.escape(b.id)}"]`);
    if (!el) {
      if (b.kind === "core") continue;
      el = doc.createElement("div");
      el.dataset.block = b.id;
      el.dataset.kind = b.kind;
    }
    const { cls, vars, align } = blockLook(b);
    const keep = el.classList.contains("abk-bsel") ? " abk-bsel" : "";
    el.className = cls + keep;
    el.removeAttribute("style");
    for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
    if (align) el.dataset.align = align;
    else delete el.dataset.align;
    el.hidden = !!b.hidden;
    if (b.kind !== "core") {
      const html = customHtml(b);
      if (el.dataset.html !== html) {
        el.innerHTML = html;
        el.dataset.html = html;
      }
    }
    box.appendChild(el);
  }
}
const LANG = "abk-editor-lang";

// The editor's own words. Russian by default (it is Dima's tool); Hebrew one click away.
const STR = {
  ru: {
    tools: "Инструменты", select: "Выбор (V)", hand: "Рука (H, или пробел + перетаскивание)",
    device: "Устройство", desktop: "Комп", phone: "Телефон",
    drafts: (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "изменение" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "изменения" : "изменений"} в черновике`,
    allLive: "Всё опубликовано", preview: "Открыть ↗", publishing: "Публикую…", publish: "Опубликовать",
    published: "Опубликовано. Сайт обновлён.",
    restore: (n: number) => `Остался неопубликованный черновик (изменений: ${n}).`, restoreYes: "Вернуть", restoreNo: "Удалить",
    pages: "Страницы", layers: "Тексты на странице", noLayers: "Здесь нет текстов для правки.",
    blocks: "Блоки страницы", add: "+ Добавить блок", show: "Показать", hide: "Скрыть", hidden: "скрыт",
    up: "↑ Выше", down: "↓ Ниже", dup: "⧉ Дублировать", del: "Удалить", locked: "Этот блок всегда первый и не двигается.",
    pt: "Отступ сверху", pb: "Отступ снизу", align: "Выравнивание", alStart: "Справа", alCenter: "По центру", alEnd: "Слева",
    size: "Размер", color: "Фон блока", noColor: "Без фона", width: "Ширина", wN: "Узко", wM: "Обычно", wW: "Широко",
    eyebrow: "Надпись сверху", title: "Заголовок", text: "Текст", label: "Текст кнопки", href: "Ссылка", src: "Ссылка на картинку", alt: "Описание картинки", h: "Высота",
    texts: "Тексты в блоке", parent: "Выбрать весь блок", block: "Блок", reset: "Сбросить вид",
    dragTip: "Перетащи, чтобы поменять порядок", blocksOf: "Блоки",
    site: "На всём сайте", nav: "≡ Меню и ссылки", guides: "✎ Сами гайды", other: "⚙ Остальные настройки",
    all: "Все", page: "Страница", allTip: "Все страницы", pageTip: "Выбранная страница",
    hint: (m: string) => `Клик по тексту: правка · колесо: сдвиг · ${m} + колесо: зум · пробел + перетаскивание: сдвиг · ${m}+Z: отменить · ${m}+Shift+Z: вернуть`,
    allFields: "Все поля курса", address: "Адрес:",
    howTo: "Нажми на любой текст на странице, чтобы его изменить. Сцены, курсы и вступление выбираются целым блоком.",
    unpublished: "Не опубликовано", none: "Ничего. Всё на сайте актуально.",
    undo: "↶ Отменить", redo: "↷ Вернуть", discard: "Выбросить черновик", changedTip: "Изменено, ещё не опубликовано",
  },
  he: {
    tools: "כלים", select: "בחירה (V)", hand: "יד (H, או רווח + גרירה)",
    device: "מכשיר", desktop: "מחשב", phone: "טלפון",
    drafts: (n: number) => `${n} שינויים בטיוטה`,
    allLive: "הכל מפורסם", preview: "תצוגה ↗", publishing: "מפרסם…", publish: "פרסום",
    published: "פורסם. האתר מעודכן.",
    restore: (n: number) => `נשארה טיוטה שלא פורסמה (${n} שינויים).`, restoreYes: "לשחזר", restoreNo: "למחוק",
    pages: "עמודים", layers: "טקסטים בעמוד", noLayers: "אין כאן טקסטים לעריכה.",
    blocks: "בלוקים בעמוד", add: "+ הוספת בלוק", show: "להציג", hide: "להסתיר", hidden: "מוסתר",
    up: "↑ למעלה", down: "↓ למטה", dup: "⧉ שכפול", del: "מחיקה", locked: "הבלוק הזה תמיד ראשון ולא זז.",
    pt: "רווח מעל", pb: "רווח מתחת", align: "יישור", alStart: "ימין", alCenter: "מרכז", alEnd: "שמאל",
    size: "גודל", color: "רקע הבלוק", noColor: "בלי רקע", width: "רוחב", wN: "צר", wM: "רגיל", wW: "רחב",
    eyebrow: "כיתוב עליון", title: "כותרת", text: "טקסט", label: "טקסט הכפתור", href: "קישור", src: "קישור לתמונה", alt: "תיאור התמונה", h: "גובה",
    texts: "טקסטים בבלוק", parent: "לבחור את כל הבלוק", block: "בלוק", reset: "לאפס עיצוב",
    dragTip: "גרור כדי לשנות סדר", blocksOf: "בלוקים",
    site: "בכל האתר", nav: "≡ תפריט וקישורים", guides: "✎ המדריכים עצמם", other: "⚙ שאר ההגדרות",
    all: "הכל", page: "עמוד", allTip: "כל העמודים", pageTip: "העמוד הנבחר",
    hint: (m: string) => `לחיצה על טקסט: עורכים אותו · גלגלת: תזוזה · ${m} + גלגלת: זום · רווח + גרירה: הזזה · ${m}+Z: ביטול · ${m}+Shift+Z: חזרה`,
    allFields: "כל השדות של הקורס", address: "כתובת:",
    howTo: "לחץ על כל טקסט בעמוד כדי לערוך אותו. סצנות, קורסים והפתיח נבחרים כבלוק שלם.",
    unpublished: "שינויים שלא פורסמו", none: "אין. כל מה שבאתר מעודכן.",
    undo: "↶ ביטול", redo: "↷ חזרה", discard: "זריקת הטיוטה", changedTip: "שונה, עוד לא פורסם",
  },
};
const DEV = {
  desktop: { w: 1440, h: 900, cols: 3, gap: 160 },
  phone: { w: 390, h: 844, cols: 7, gap: 90 },
} as const;
type Device = keyof typeof DEV;
const DRAFT = "abk-editor-draft";

const INJECT = `
[data-block]{cursor:default}
[data-block]:hover{outline:1px dashed rgba(47,140,255,.55);outline-offset:-1px}
[data-block].abk-bsel{outline:3px solid #2f8cff!important;outline-offset:-3px}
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
  const [lang, setLang] = useState<Lang>("ru");
  // Mac shows ⌘, Windows and Linux show Ctrl. Both keys work everywhere.
  const [mod, setMod] = useState("Ctrl");
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- browser-only facts, readable after mount */
    setMounted(true);
    if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) setMod("⌘");
    try {
      const l = localStorage.getItem(LANG);
      if (l === "he" || l === "ru") setLang(l);
    } catch {}
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  const t = STR[lang];
  const switchLang = (l: Lang) => {
    setLang(l);
    try {
      localStorage.setItem(LANG, l);
    } catch {}
  };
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
  // In Hebrew the first page sits at the top right, like the site; in Russian at the top left.
  const pos = (i: number) => ({
    x: (lang === "he" ? Math.min(D.cols, PAGES.length) - 1 - (i % D.cols) : i % D.cols) * (D.w + D.gap),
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
  const paintLive = useCallback((doc: Document, s: SiteSettings, path: string) => {
    paintBlocks(doc, resolveBlocks(keyOf(path), s.layout));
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
          const blk = t.closest<HTMLElement>("[data-block]");
          if (t.closest("a,button,summary") || hit || blk) e.preventDefault();
          if (hit || blk) {
            e.stopPropagation();
            setPage(path);
            setSel(hit ? hit.dataset.edit! : `block:${blk!.dataset.block}`);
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
      paintLive(doc, draftRef.current, path);
      if (path === page) collectLayers();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- zoomAt and collectLayers read refs and state setters only
    [paintLive, page],
  );

  // Every change shows in every frame at once.
  useEffect(() => {
    frames.current.forEach(
      (f, path) => f.contentDocument && paintLive(f.contentDocument, draft, path),
    );
  }, [draft, paintLive]);

  // The selected element is outlined in its frame.
  useEffect(() => {
    frames.current.forEach((f) => {
      const doc = f.contentDocument;
      if (!doc) return;
      doc
        .querySelectorAll(".abk-sel,.abk-bsel")
        .forEach((el) => el.classList.remove("abk-sel", "abk-bsel"));
      if (sel?.startsWith("block:")) {
        if (f !== frames.current.get(page)) return;
        doc
          .querySelector(`[data-block="${CSS.escape(sel.slice(6))}"]`)
          ?.classList.add("abk-bsel");
      } else if (sel)
        doc
          .querySelectorAll(`[data-edit="${CSS.escape(sel)}"]`)
          .forEach((el) => el.classList.add("abk-sel"));
    });
  }, [sel, reload, page, draft]);

   
   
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
  // ---------- blocks ----------
  const pkey = keyOf(page);
  const blocks = resolveBlocks(pkey, draft.layout);
  const setBlocks = (list: Block[]) => change(`layout.${pkey}`, list);
  const patchBlock = (id: string, patch: Partial<Block>) =>
    setBlocks(blocks.map((b) => (b.id === id ? clean({ ...b, ...patch }) : b)));
  const moveBlock = (id: string, to: number) => {
    const from = blocks.findIndex((b) => b.id === id);
    if (from < 0 || to < 0 || to >= blocks.length || from === to) return;
    if (coreInfo(pkey, id)?.locked || coreInfo(pkey, blocks[to].id)?.locked) return;
    const next = [...blocks];
    next.splice(to, 0, next.splice(from, 1)[0]);
    setBlocks(next);
  };
  const addBlock = (kind: Exclude<BlockKind, "core">, copy?: Block) => {
    const taken = blocks.map((b) => b.id);
    const b = copy ? { ...copy, id: newBlock(kind, taken).id } : newBlock(kind, taken);
    const at = sel?.startsWith("block:") ? blocks.findIndex((x) => x.id === sel.slice(6)) + 1 : blocks.length;
    const next = [...blocks];
    next.splice(Math.max(at, 1), 0, b);
    setBlocks(next);
    setSel(`block:${b.id}`);
  };
  const blockName = (b: Block) => {
    if (b.kind === "core") return coreInfo(pkey, b.id)?.[lang] ?? b.id;
    const k = KIND_LABEL[b.kind][lang];
    const sub = b.title || b.label || b.alt || "";
    return sub ? `${k}: ${sub}` : k;
  };
  const [dragId, setDragId] = useState<string | null>(null);
  // What the frame says about the selection: the texts inside a selected block, or the block around a selected text.
  const [blockTexts, setBlockTexts] = useState<string[]>([]);
  const [parentId, setParentId] = useState<string | null>(null);
  useEffect(() => {
    const doc = frames.current.get(page)?.contentDocument;
    const el = sel?.startsWith("block:") ? doc?.querySelector(`[data-block="${CSS.escape(sel.slice(6))}"]`) : null;
    const around = sel && !sel.startsWith("block:") ? doc?.querySelector(`[data-edit="${CSS.escape(sel)}"]`)?.closest<HTMLElement>("[data-block]") : null;
     
    setBlockTexts(el ? [...new Set([...el.querySelectorAll<HTMLElement>("[data-edit]")].map((x) => x.dataset.edit!))] : []);
    setParentId(around?.dataset.block ?? null);
     
  }, [sel, page, reload]);
  const lab = (c: string) => {
    const m = c.match(/^layout\.(.+)$/);
    if (m) return `${t.blocksOf}: ${PAGES.find((p) => p.key === m[1])?.label[lang] ?? m[1]}`;
    return labelOf(c, draft, lang);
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
    setMsg({ ok: true, text: STR[lang].published });
    try {
      localStorage.removeItem(DRAFT);
    } catch {}
    setReload((r) => r + 1);
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const typing = (e.target as Element)?.closest?.("input,textarea");
      const k = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && (k === "z" || k === "y") && !typing) {
        e.preventDefault();
        if (e.shiftKey || k === "y") redo();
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
      if (e.shiftKey && e.code === "Digit1") fit();
      if (e.shiftKey && e.code === "Digit2") fit(page);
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

  const group = sel ? groupFor(sel, draft, lang) : null;
  const curPage = PAGES.find((p) => p.path === page)!;

  return (
    <div className="ed" dir={lang === "he" ? "rtl" : "ltr"} lang={lang}>
      <header className="ed-top">
        <b className="ed-logo">
          abrekov <span>· editor</span>
        </b>
        <div className="ed-tools" role="toolbar" aria-label={t.tools}>
          <button
            aria-pressed={tool === "select"}
            onClick={() => setTool("select")}
            title={t.select}
          >
            ↖
          </button>
          <button
            aria-pressed={tool === "hand"}
            onClick={() => setTool("hand")}
            title={t.hand}
          >
            ✋
          </button>
        </div>
        <span className="ed-where">
          {curPage.label[lang]}
          {group ? ` · ${group.title}` : ""}
        </span>
        <div className="ed-seg" role="group" aria-label={t.device}>
          <button
            aria-pressed={device === "desktop"}
            onClick={() => setDevice("desktop")}
          >
            {t.desktop}
          </button>
          <button
            aria-pressed={device === "phone"}
            onClick={() => setDevice("phone")}
          >
            {t.phone}
          </button>
        </div>
        <span className="ed-state" role="status">
          {msg ? (
            <span className={msg.ok ? "ok" : "err"}>{msg.text}</span>
          ) : changes.length ? (
            t.drafts(changes.length)
          ) : (
            t.allLive
          )}
        </span>
        <div className="ed-seg" role="group" aria-label="Язык · שפה">
          <button aria-pressed={lang === "ru"} onClick={() => switchLang("ru")}>
            RU
          </button>
          <button aria-pressed={lang === "he"} onClick={() => switchLang("he")}>
            HE
          </button>
        </div>
        <a className="ed-btn" href={page} target="_blank" rel="noreferrer">
          {t.preview}
        </a>
        <button
          className="ed-btn pub"
          onClick={publish}
          disabled={busy || !changes.length}
        >
          {busy ? t.publishing : t.publish}
        </button>
      </header>

      {restore && (
        <div className="ed-restore" role="alert">
          {t.restore(changedPaths(base, restore).length)}
          <button
            onClick={() => {
              setDraft(restore);
              setRestore(null);
            }}
          >
            {t.restoreYes}
          </button>
          <button
            onClick={() => {
              setRestore(null);
              try {
                localStorage.removeItem(DRAFT);
              } catch {}
            }}
          >
            {t.restoreNo}
          </button>
        </div>
      )}

      <aside className="ed-left">
        <section>
          <h2>
            {t.pages} <span>{PAGES.length}</span>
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
              ▣ {p.label[lang]}
            </button>
          ))}
        </section>
        <section>
          <h2>
            {t.blocks} <span>{blocks.length}</span>
          </h2>
          {blocks.map((b, i) => {
            const locked = b.kind === "core" && coreInfo(pkey, b.id)?.locked;
            return (
              <div
                key={b.id}
                className={`ed-blk${dragId === b.id ? " drag" : ""}${b.hidden ? " off" : ""}`}
                draggable={!locked}
                title={locked ? t.locked : t.dragTip}
                onDragStart={(e) => {
                  setDragId(b.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                  if (dragId && !locked) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragId) moveBlock(dragId, i);
                  setDragId(null);
                }}
                onDragEnd={() => setDragId(null)}
              >
                <span className="h" aria-hidden>
                  {locked ? "🔒" : "⠿"}
                </span>
                <button
                  className="n"
                  aria-current={sel === `block:${b.id}`}
                  onClick={() => {
                    setSel(`block:${b.id}`);
                    frames.current
                      .get(page)
                      ?.contentDocument?.querySelector(`[data-block="${CSS.escape(b.id)}"]`)
                      ?.scrollIntoView({ block: "start", behavior: "smooth" });
                  }}
                >
                  {blockName(b)}
                  {b.hidden ? ` · ${t.hidden}` : ""}
                </button>
                {!locked && (
                  <button
                    className="eye"
                    aria-label={b.hidden ? t.show : t.hide}
                    title={b.hidden ? t.show : t.hide}
                    onClick={() => patchBlock(b.id, { hidden: !b.hidden })}
                  >
                    {b.hidden ? "◌" : "◉"}
                  </button>
                )}
              </div>
            );
          })}
          <div className="ed-add">
            <span>{t.add}</span>
            {(Object.keys(KIND_LABEL) as Exclude<BlockKind, "core">[]).map((k) => (
              <button key={k} onClick={() => addBlock(k)}>
                {KIND_LABEL[k][lang]}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h2>{t.layers}</h2>
          {layers.length === 0 && (
            <p className="ed-mu">{t.noLayers}</p>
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
              {labelOf(l, draft, lang)}
            </button>
          ))}
        </section>
        <section>
          <h2>{t.site}</h2>
          <button
            className="ed-row"
            aria-current={sel === "ui.nav"}
            onClick={() => setSel("ui.nav")}
          >
            {t.nav}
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
            {t.guides}
          </a>
          <a className="ed-row" href="/admin/settings">
            {t.other}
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
                  {p.label[lang]}
                </button>
                {mounted && (
                  <iframe
                    key={`${device}-${reload}`}
                    ref={(f) => {
                      if (f) frames.current.set(p.path, f);
                      else frames.current.delete(p.path);
                    }}
                    src={`${p.path}?edit=1`}
                    title={p.label[lang]}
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
          <button onClick={() => fit()} title={`${t.allTip} (Shift+1)`}>
            {t.all}
          </button>
          <button onClick={() => fit(page)} title={`${t.pageTip} (Shift+2)`}>
            {t.page}
          </button>
          <span>{Math.round(view.z * 100)}%</span>
        </div>
        <p className="ed-hint">{t.hint(mod)}</p>
      </main>

      <aside className="ed-right">
        {sel?.startsWith("block:") && blocks.some((b) => b.id === sel.slice(6)) ? (
          <BlockPanel
            b={blocks.find((b) => b.id === sel.slice(6))!}
            index={blocks.findIndex((b) => b.id === sel.slice(6))}
            count={blocks.length}
            locked={!!coreInfo(pkey, sel.slice(6))?.locked}
            name={blockName(blocks.find((b) => b.id === sel.slice(6))!)}
            texts={blockTexts}
            t={t}
            lang={lang}
            draft={draft}
            onPatch={(patch) => patchBlock(sel.slice(6), patch)}
            onMove={(to) => moveBlock(sel.slice(6), to)}
            onDup={(b) => b.kind !== "core" && addBlock(b.kind, b)}
            onDelete={() => {
              setBlocks(blocks.filter((b) => b.id !== sel.slice(6)));
              setSel(null);
            }}
            onPick={setSel}
          />
        ) : group ? (
          <section>
            <h2>{group.title}</h2>
            {parentId && (
              <button className="ed-link" onClick={() => setSel(`block:${parentId}`)}>
                ▣ {t.parent}
              </button>
            )}
            {group.note && (
              <button className="ed-link" onClick={() => setSel(group.note!)}>
                {t.allFields}:{" "}
                {
                  draft.courses[
                    group.note.split(".")[1] as keyof SiteSettings["courses"]
                  ]?.name
                }
              </button>
            )}
            {group.fields.map((f) => (
              <FieldEditor
                key={f.path}
                f={f}
                tip={t.changedTip}
                value={getAt(draft, f.path)}
                changed={changes.includes(f.path)}
                onChange={(v) => change(f.path, v)}
              />
            ))}
          </section>
        ) : (
          <section>
            <h2>{curPage.label[lang]}</h2>
            <p className="ed-mu">
              {t.address}{" "}
              <span className="ltr">
                abrekov4u.com{page === "/" ? "" : page}
              </span>
            </p>
            <p className="ed-mu">
              {t.howTo}
            </p>
          </section>
        )}
        <section>
          <h2>
            {t.unpublished} <span>{changes.length}</span>
          </h2>
          {changes.length === 0 && (
            <p className="ed-mu">{t.none}</p>
          )}
          {changes.slice(0, 30).map((c) => (
            <button
              key={c}
              className="ed-row sub"
              onClick={() => setSel(c.startsWith("layout.") ? null : (c.match(/^home\.scenes#[^.]+/)?.[0] ?? c))}
            >
              ✎ {lab(c)}
            </button>
          ))}
          {changes.length > 0 && (
            <div className="ed-acts">
              <button onClick={undo} disabled={!hist.past.length}>
                {t.undo}
              </button>
              <button onClick={redo} disabled={!hist.future.length}>
                {t.redo}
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
                {t.discard}
              </button>
            </div>
          )}
        </section>
      </aside>
    </div>
  );
}

type Strings = (typeof STR)["ru"] | (typeof STR)["he"];
function BlockPanel({
  b, index, count, locked, name, texts, t, lang, draft, onPatch, onMove, onDup, onDelete, onPick,
}: {
  b: Block; index: number; count: number; locked: boolean; name: string; texts: string[]; t: Strings; lang: Lang; draft: SiteSettings;
  onPatch: (p: Partial<Block>) => void; onMove: (to: number) => void; onDup: (b: Block) => void; onDelete: () => void; onPick: (path: string) => void;
}) {
  const num = (k: "pt" | "pb", label: string) => (
    <label className="ed-f">
      <span className="ed-lbl">
        {label} <output>{b[k] ?? 0}px</output>
      </span>
      <input type="range" min={-200} max={400} step={8} value={b[k] ?? 0} onChange={(e) => onPatch({ [k]: Number(e.target.value) })} />
    </label>
  );
  const seg = <K extends "align" | "width">(k: K, opts: [Block[K], string][]) => (
    <div className="ed-seg sm" role="group">
      {opts.map(([v, l]) => (
        <button key={String(v)} aria-pressed={(b[k] ?? opts[0][0]) === v} onClick={() => onPatch({ [k]: v } as Partial<Block>)}>
          {l}
        </button>
      ))}
    </div>
  );
  const txt = (k: "eyebrow" | "title" | "text" | "label" | "href" | "src" | "alt", label: string, area = false) => (
    <label className="ed-f">
      <span className="ed-lbl">{label}</span>
      {area ? (
        <textarea dir="auto" rows={4} value={b[k] ?? ""} onChange={(e) => onPatch({ [k]: e.target.value })} />
      ) : (
        <input dir={k === "href" || k === "src" ? "ltr" : "auto"} value={b[k] ?? ""} onChange={(e) => onPatch({ [k]: e.target.value })} />
      )}
    </label>
  );
  return (
    <section>
      <h2>
        {t.block}: {name}
      </h2>
      {locked ? (
        <p className="ed-mu">{t.locked}</p>
      ) : (
        <>
          <div className="ed-acts">
            <button onClick={() => onMove(index - 1)} disabled={index <= 0}>{t.up}</button>
            <button onClick={() => onMove(index + 1)} disabled={index >= count - 1}>{t.down}</button>
            <button onClick={() => onPatch({ hidden: !b.hidden })}>{b.hidden ? t.show : t.hide}</button>
            {b.kind !== "core" && <button onClick={() => onDup(b)}>{t.dup}</button>}
            {b.kind !== "core" && <button className="danger" onClick={onDelete}>{t.del}</button>}
          </div>
          {b.kind === "text" && (
            <>
              {txt("eyebrow", t.eyebrow)}
              {txt("title", t.title, true)}
              {txt("text", t.text, true)}
            </>
          )}
          {b.kind === "button" && (
            <>
              {txt("label", t.label)}
              {txt("href", t.href)}
            </>
          )}
          {b.kind === "image" && (
            <>
              {txt("src", t.src)}
              {txt("alt", t.alt)}
            </>
          )}
          {b.kind === "space" ? (
            <label className="ed-f">
              <span className="ed-lbl">
                {t.h} <output>{b.h ?? 80}px</output>
              </span>
              <input type="range" min={0} max={600} step={8} value={b.h ?? 80} onChange={(e) => onPatch({ h: Number(e.target.value) })} />
            </label>
          ) : (
            <>
              {num("pt", t.pt)}
              {num("pb", t.pb)}
              <div className="ed-f">
                <span className="ed-lbl">{t.align}</span>
                {seg("align", [["start", t.alStart], ["center", t.alCenter], ["end", t.alEnd]])}
              </div>
              {b.kind !== "core" && (
                <div className="ed-f">
                  <span className="ed-lbl">{t.width}</span>
                  {seg("width", [["normal", t.wM], ["narrow", t.wN], ["wide", t.wW]])}
                </div>
              )}
              <label className="ed-f">
                <span className="ed-lbl">
                  {t.size} <output>{Math.round((b.size ?? 1) * 100)}%</output>
                </span>
                <input type="range" min={0.6} max={1.6} step={0.05} value={b.size ?? 1} onChange={(e) => onPatch({ size: Number(e.target.value) })} />
              </label>
              <div className="ed-f">
                <span className="ed-lbl">{t.color}</span>
                <div className="ed-sw" role="radiogroup" aria-label={t.color}>
                  <button role="radio" aria-checked={!b.color} title={t.noColor} className="none" onClick={() => onPatch({ color: undefined })} />
                  {(Object.keys(PALETTES) as PaletteKey[]).map((k) => (
                    <button
                      key={k}
                      role="radio"
                      aria-checked={b.color === k}
                      title={PALETTES[k].label}
                      onClick={() => onPatch({ color: k })}
                      style={{ background: PALETTES[k].bg, boxShadow: `inset 0 0 0 5px ${PALETTES[k].bg}, inset 0 0 0 20px ${PALETTES[k].accent}` }}
                    />
                  ))}
                </div>
              </div>
              <button className="ed-link" onClick={() => onPatch({ pt: undefined, pb: undefined, align: undefined, size: undefined, color: undefined })}>
                {t.reset}
              </button>
            </>
          )}
        </>
      )}
      {texts.length > 0 && (
        <>
          <h3 className="ed-sub">{t.texts}</h3>
          {texts.map((x) => (
            <button key={x} className="ed-row sub" onClick={() => onPick(x)}>
              ✎ {labelOf(x, draft, lang)}
            </button>
          ))}
        </>
      )}
    </section>
  );
}

function FieldEditor({
  f,
  tip,
  value,
  changed,
  onChange,
}: {
  f: Field;
  tip: string;
  value: unknown;
  changed: boolean;
  onChange: (v: unknown) => void;
}) {
  const id = `f-${f.path.replace(/[^a-z0-9]/gi, "-")}`;
  const lbl = (
    <span className="ed-lbl">
      {f.label}
      {changed && <i title={tip} />}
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
          dir="auto"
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
          dir={f.kind === "url" ? "ltr" : "auto"}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {f.hint && <small>{f.hint}</small>}
    </label>
  );
}
