import { z } from "zod";
import { PALETTES, type PaletteKey } from "./home-schema";

// The layout of every page as a list of blocks, editable on the canvas editor: order, hidden, spacing,
// alignment, size and colour. "core" blocks are the page's own sections (their content is edited as
// text); the other kinds are blocks Dima adds himself: a text, a button, an image, an empty space.
// Saved in site_settings.layout, keyed by page. A page with nothing saved uses its default order.

export type Lang = "ru" | "he";
export const BLOCK_KINDS = ["core", "text", "button", "image", "space"] as const;
export type BlockKind = (typeof BLOCK_KINDS)[number];

const link = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^(https:\/\/|\/(?!\/)|#|mailto:)/.test(v), "קישור: https://, / או #")
  .optional();

export const blockSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  kind: z.enum(BLOCK_KINDS),
  hidden: z.boolean().optional(),
  pt: z.number().int().min(-300).max(600).optional(),
  pb: z.number().int().min(-300).max(600).optional(),
  align: z.enum(["start", "center", "end"]).optional(),
  size: z.number().min(0.5).max(2).optional(),
  color: z.string().max(20).optional(),
  width: z.enum(["narrow", "normal", "wide"]).optional(),
  // content of the blocks Dima adds
  eyebrow: z.string().max(80).optional(),
  title: z.string().max(300).optional(),
  text: z.string().max(3000).optional(),
  label: z.string().max(80).optional(),
  href: link,
  src: link,
  alt: z.string().max(200).optional(),
  h: z.number().int().min(0).max(800).optional(),
});
export type Block = z.infer<typeof blockSchema>;

export const PAGE_KEYS = ["home", "resources", "courses", "agents", "video-editing", "learn", "about"] as const;
export type PageKey = (typeof PAGE_KEYS)[number];
export const layoutSchema = z.partialRecord(z.enum(PAGE_KEYS), z.array(blockSchema).max(60));
export type Layout = z.infer<typeof layoutSchema>;

type Core = { id: string; ru: string; he: string; locked?: boolean };
const COURSE_BLOCKS: Core[] = [
  { id: "hero", ru: "Шапка курса и форма", he: "פתיח וטופס" },
  { id: "faq", ru: "Вопросы и ответы", he: "שאלות ותשובות" },
  { id: "more", ru: "Ещё курсы", he: "עוד קורסים" },
];
// Each page's own sections, in their default order.
export const PAGE_BLOCKS: Record<PageKey, Core[]> = {
  home: [
    { id: "story", ru: "История (чат и сцены)", he: "הסיפור (צ'אט וסצנות)", locked: true },
    { id: "hub", ru: "Карта сайта", he: "מפת האתר" },
    { id: "library", ru: "Гайды", he: "מדריכים" },
  ],
  resources: [
    { id: "head", ru: "Заголовок", he: "כותרת" },
    { id: "library", ru: "Список гайдов", he: "רשימת המדריכים" },
    { id: "note", ru: "Строка про закрытые гайды", he: "שורה על מדריכים בקישור" },
  ],
  courses: [
    { id: "head", ru: "Заголовок", he: "כותרת" },
    { id: "list", ru: "Список курсов", he: "רשימת הקורסים" },
  ],
  agents: COURSE_BLOCKS,
  "video-editing": COURSE_BLOCKS,
  learn: [
    { id: "head", ru: "Заголовок", he: "כותרת" },
    { id: "main", ru: "Пути и форма", he: "דרכים וטופס" },
    { id: "community", ru: "Строка про сообщество", he: "שורת הקהילה" },
  ],
  about: [
    { id: "intro", ru: "Обо мне", he: "עליי" },
    { id: "next", ru: "Куда дальше", he: "לאן עכשיו" },
  ],
};

export const KIND_LABEL: Record<Exclude<BlockKind, "core">, Record<Lang, string>> = {
  text: { ru: "Текст", he: "טקסט" },
  button: { ru: "Кнопка", he: "כפתור" },
  image: { ru: "Картинка", he: "תמונה" },
  space: { ru: "Отступ", he: "רווח" },
};

export function coreInfo(page: PageKey, id: string): Core | undefined {
  return PAGE_BLOCKS[page].find((c) => c.id === id);
}

// The page's blocks in order: what was saved, plus any of the page's own sections it does not list yet
// (a section added to the code later appears at its default place), minus ones the page no longer has.
export function resolveBlocks(page: PageKey, layout: Layout | undefined): Block[] {
  const core = PAGE_BLOCKS[page];
  const saved = (layout?.[page] ?? []).filter((b) => b.kind !== "core" || core.some((c) => c.id === b.id));
  const out = [...saved];
  core.forEach((c, i) => {
    if (out.some((b) => b.kind === "core" && b.id === c.id)) return;
    const prev = i > 0 ? out.findIndex((b) => b.kind === "core" && b.id === core[i - 1].id) : -1;
    out.splice(prev + 1, 0, { id: c.id, kind: "core" });
  });
  // The locked story always opens the home page.
  const lock = out.findIndex((b) => coreInfo(page, b.id)?.locked && b.kind === "core");
  if (lock > 0) out.unshift(...out.splice(lock, 1));
  return out;
}

export const newBlock = (kind: Exclude<BlockKind, "core">, taken: string[]): Block => {
  let n = 1;
  while (taken.includes(`${kind}-${n}`)) n++;
  const id = `${kind}-${n}`;
  if (kind === "text") return { id, kind, title: "כותרת חדשה", text: "טקסט", width: "normal" };
  if (kind === "button") return { id, kind, label: "לחץ כאן", href: "/resources", align: "start" };
  if (kind === "image") return { id, kind, src: "", alt: "", width: "normal" };
  return { id, kind, h: 80 };
};

const isPal = (k: string | undefined): k is PaletteKey => !!k && Object.hasOwn(PALETTES, k);

// The wrapper's class, data and CSS variables. Used by the server render and by the editor's live paint,
// so the two never differ.
export function blockLook(b: Block): { cls: string; vars: Record<string, string>; align?: string } {
  const vars: Record<string, string> = {};
  if (b.pt) vars["--pt"] = `${b.pt}px`;
  if (b.pb) vars["--pb"] = `${b.pb}px`;
  if (b.size && b.size !== 1) vars["--sz"] = String(b.size);
  if (b.kind === "space") vars["--h"] = `${b.h ?? 80}px`;
  let cls = `blk${b.kind === "core" ? "" : ` cb cb-${b.kind}`}`;
  if (isPal(b.color)) {
    const p = PALETTES[b.color];
    Object.assign(vars, { "--bg": p.bg, "--fg": p.fg, "--accent": p.accent, "--accentInk": p.accentInk, "--soft": p.soft, "--softInk": p.softInk, "--pmu": p.mu });
    cls += " tint";
  }
  if (b.width && b.kind !== "core") cls += ` w-${b.width}`;
  return { cls, vars, align: b.align };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const okUrl = (u: string | undefined) => (u && /^(https:\/\/|\/(?!\/)|#|mailto:)/.test(u.trim()) ? u.trim() : "");

// The inner markup of a block Dima added. Plain HTML from escaped text, so the server and the editor
// render it the same way.
export function customHtml(b: Block): string {
  if (b.kind === "text") {
    const paras = (b.text ?? "").split(/\n+/).filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join("");
    return `<div class="lw"><div class="cb-in">${b.eyebrow ? `<span class="m">${esc(b.eyebrow)}</span>` : ""}${b.title ? `<h2 class="F">${esc(b.title).replace(/\n/g, "<br>")}</h2>` : ""}${paras}</div></div>`;
  }
  if (b.kind === "button") {
    const href = okUrl(b.href) || "#";
    const ext = href.startsWith("https://") ? ' target="_blank" rel="noopener noreferrer"' : "";
    return `<div class="lw"><div class="cb-in"><a class="btn solid" href="${esc(href)}"${ext}>${esc(b.label || "…")}</a></div></div>`;
  }
  if (b.kind === "image") {
    const src = okUrl(b.src);
    return `<div class="lw"><div class="cb-in">${src ? `<img src="${esc(src)}" alt="${esc(b.alt ?? "")}" loading="lazy" decoding="async">` : `<div class="cb-ph">תמונה · הדבק קישור</div>`}</div></div>`;
  }
  if (b.kind === "space") return "";
  return "";
}
