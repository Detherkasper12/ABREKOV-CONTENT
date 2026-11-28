// What the visual editor shows for a selected element: which settings it edits, with labels in
// Dima's words. A path is "home.hubTitle", "ui.navGuides", "courses.agents-course" (a whole course),
// "courses.agents-course.title" (one field of it), "home.scenes#app" (a whole scene), "home.hero", "home.fin".
import type { SiteSettings } from "./settings-schema";

export type FieldKind = "text" | "area" | "palette" | "toggle" | "template" | "url";
export type Field = { path: string; label: string; kind: FieldKind; hint?: string };
export type Group = { title: string; fields: Field[]; note?: string };

const UI: Record<string, string> = {
  navGuides: "תפריט: מדריכים",
  navCourses: "תפריט: קורסים",
  navLearn: "תפריט: ללמוד עוד",
  navAbout: "תפריט: עליי",
  navHome: "סרגל בטלפון: בית",
  navCta: "הכפתור בכותרת",
  menuGuidesNote: "תפריט: שורה ליד מדריכים",
  menuLearnNote: "תפריט: שורה ליד ללמוד עוד",
  menuAboutNote: "תפריט: שורה ליד עליי",
  communityLabel: "שם הקהילה בתפריט ובתחתית",
  hubGuidesText: "מפת האתר: טקסט המדריכים",
  hubLearnText: "מפת האתר: טקסט ללמוד עוד",
  coursesOtherTitle: "קורסים: כרטיס אחרון, כותרת",
  coursesOtherText: "קורסים: כרטיס אחרון, טקסט",
  courseFaqTitle: "עמוד קורס: כותרת השאלות",
  courseMoreTitle: "עמוד קורס: כותרת עוד קורסים",
  courseFormTitle: "עמוד קורס: כותרת הטופס",
  courseStateLine: "עמוד קורס: שורת המצב",
  learnPathsTitle: "ללמוד עוד: כותרת הדרכים",
  learnGuidesText: "ללמוד עוד: טקסט המדריכים",
  learnOtherTitle: "ללמוד עוד: כרטיס אחרון, כותרת",
  learnOtherText: "ללמוד עוד: כרטיס אחרון, טקסט",
  learnFormTitle: "ללמוד עוד: כותרת הטופס",
};

const HOME: Record<string, [string, FieldKind, string?]> = {
  prompt: ["הפרומפט הגרוע", "text"],
  lead: ["פתיח מתחת לפרומפט", "area", "המשפט הראשון הוא הכותרת של הדף"],
  hint: ["רמז להחלקה", "text"],
  skipLabel: ["כפתור דילוג למדריכים", "text"],
  aiReply: ["תשובת ה־AI", "area"],
  aiNote: ["שורה אפורה אחרי התשובה", "text"],
  finalePrompt: ["הפרומפט הטוב", "area"],
  finaleTitle: ["הכותרת בסוף", "area", "שורה חדשה = שבירת שורה"],
  libraryTitle: ["כותרת המדריכים", "text"],
  libraryText: ["טקסט המדריכים", "area"],
  aboutTitle: ["כותרת עליי", "text"],
  aboutLine: ["משפט עליי", "text"],
  aboutText: ["טקסט בעמוד עליי", "area", "שורה חדשה = פסקה חדשה"],
  aboutRows: ["שורות עליי", "area", '"LABEL | טקסט" בכל שורה'],
  aboutPhoto: ["תמונה עליי (קישור)", "url"],
  hubTitle: ["מפת האתר: כותרת", "text"],
  hubText: ["מפת האתר: טקסט", "area"],
  coursesTitle: ["עמוד הקורסים: כותרת", "text"],
  coursesText: ["עמוד הקורסים: טקסט", "area"],
  communityTitle: ["קהילה: כותרת", "text"],
  communityText: ["קהילה: טקסט", "text"],
};

const COURSE: [string, string, FieldKind, string?][] = [
  ["hidden", "מוסתר מהאתר", "toggle", "מוסתר: נעלם מכל האתר, והעמוד שלו לא נפתח"],
  ["name", "שם קצר", "text", "בתפריט, במפת האתר ובתחתית"],
  ["statusLabel", "סטטוס", "text", "למשל: בקרוב · רשימת המתנה"],
  ["title", "כותרת העמוד", "text"],
  ["lead", "פתיח", "area"],
  ["description", "תיאור קצר", "area", "לגוגל, ובכרטיס במפת האתר"],
  ["palette", "צבעים", "palette"],
  ["wishLabel", "שאלה בטופס", "text"],
  ["button", "כפתור הטופס", "text"],
  ["consent", "טקסט ההסכמה", "area"],
  ["guideLabel", "המדריך החינמי: שם", "text"],
  ["guideHref", "המדריך החינמי: קישור", "url"],
  ["faq", "שאלות ותשובות", "area", '"שאלה | תשובה" בכל שורה'],
  ["offerTitle", "הצעה בסוף מדריך: כותרת", "text"],
  ["offerText", "הצעה בסוף מדריך: טקסט", "area"],
  ["offerButton", "הצעה בסוף מדריך: כפתור", "text"],
];

const SCENE: [string, string, FieldKind, string?][] = [
  ["enabled", "מוצג", "toggle"],
  ["name", "שם בכרטיס התשובה", "text"],
  ["prompt", "הפרומפט בראש הסצנה", "text"],
  ["template", "תבנית", "template"],
  ["palette", "צבעים", "palette"],
  ["title", "כותרת", "area"],
  ["big", "המספר / המילה הגדולה", "text"],
  ["value", "שורת הערך", "area"],
  ["ctaLabel", "כפתור", "text"],
  ["ctaHref", "קישור הכפתור", "url"],
  ["items", "פריטים (שורה לכל פריט)", "area"],
];

export function groupFor(path: string, s: SiteSettings): Group | null {
  const [root, ...rest] = path.split(".");
  if (root === "ui") {
    if (rest[0] === "nav") return { title: "תפריט", fields: ["navGuides", "navCourses", "navLearn", "navAbout", "navHome", "navCta", "menuGuidesNote", "menuLearnNote", "menuAboutNote", "communityLabel"].map((k) => ({ path: `ui.${k}`, label: UI[k], kind: "text" as const })) };
    return UI[rest[0]] ? { title: UI[rest[0]], fields: [{ path, label: UI[rest[0]], kind: "text" }] } : null;
  }
  if (root === "courses") {
    const list = rest[0] as keyof SiteSettings["courses"];
    const c = s.courses[list];
    if (!c) return null;
    const all = COURSE.filter(([k]) => !(list === "learn" && (k === "hidden" || k === "guideLabel" || k === "guideHref" || k === "faq")));
    const pick = rest[1] ? all.filter(([k]) => k === rest[1]) : all;
    return {
      title: rest[1] ? `${c.name}: ${pick[0]?.[1] ?? rest[1]}` : c.name,
      fields: pick.map(([k, label, kind, hint]) => ({ path: `courses.${list}.${k}`, label, kind, hint })),
      note: rest[1] ? `courses.${list}` : undefined,
    };
  }
  if (root === "home") {
    const k = rest.join(".");
    if (k === "hero") return { title: "פתיח (הצ'אט)", fields: ["prompt", "lead", "hint", "skipLabel", "aiReply", "aiNote"].map((f) => homeField(f)) };
    if (k === "fin") return { title: "הסוף: הפרומפט הטוב", fields: ["finalePrompt", "finaleTitle"].map((f) => homeField(f)) };
    if (k.startsWith("scenes#")) {
      const id = k.slice(7);
      const sc = s.home.scenes.find((x) => x.id === id);
      if (!sc) return null;
      return { title: `סצנה: ${sc.name || sc.prompt}`, fields: SCENE.map(([f, label, kind, hint]) => ({ path: `home.scenes#${id}.${f}`, label, kind, hint })) };
    }
    return HOME[k] ? { title: HOME[k][0], fields: [homeField(k)] } : null;
  }
  return null;
}

function homeField(k: string): Field {
  const [label, kind, hint] = HOME[k];
  return { path: `home.${k}`, label, kind, hint };
}

// Reading and writing a value by path, on a copy of the settings.
export function getAt(s: SiteSettings, path: string): unknown {
  const ref = locate(s, path);
  return ref ? ref.obj[ref.key] : undefined;
}

export function setAt(s: SiteSettings, path: string, value: unknown): SiteSettings {
  const next = structuredClone(s);
  const ref = locate(next, path);
  if (ref) ref.obj[ref.key] = value;
  return next;
}

function locate(s: SiteSettings, path: string): { obj: Record<string, unknown>; key: string } | null {
  const m = path.match(/^home\.scenes#([^.]+)\.(.+)$/);
  if (m) {
    const sc = s.home.scenes.find((x) => x.id === m[1]);
    return sc ? { obj: sc as unknown as Record<string, unknown>, key: m[2] } : null;
  }
  const parts = path.split(".");
  let obj = s as unknown as Record<string, unknown>;
  for (const p of parts.slice(0, -1)) {
    if (!obj[p] || typeof obj[p] !== "object") return null;
    obj = obj[p] as Record<string, unknown>;
  }
  return { obj, key: parts[parts.length - 1] };
}

// The label of a path, for the layers list and the list of unpublished changes.
export function labelOf(path: string, s: SiteSettings): string {
  const g = groupFor(path, s);
  if (!g) return path;
  const f = g.fields.find((x) => x.path === path);
  return f ? (g.fields.length > 1 ? `${g.title} · ${f.label}` : g.title) : g.title;
}

// Every leaf path whose value differs between two settings objects.
export function changedPaths(a: SiteSettings, b: SiteSettings): string[] {
  const out: string[] = [];
  const walk = (x: unknown, y: unknown, p: string) => {
    if (JSON.stringify(x) === JSON.stringify(y)) return;
    if (x && y && typeof x === "object" && typeof y === "object" && !Array.isArray(x)) {
      for (const k of new Set([...Object.keys(x), ...Object.keys(y as object)])) walk((x as Record<string, unknown>)[k], (y as Record<string, unknown>)[k], p ? `${p}.${k}` : k);
      return;
    }
    if (p === "home.scenes" && Array.isArray(x) && Array.isArray(y)) {
      for (const sc of y as { id: string }[]) {
        const old = (x as { id: string }[]).find((o) => o.id === sc.id);
        for (const k of Object.keys(sc)) if (JSON.stringify(old?.[k as keyof typeof old]) !== JSON.stringify(sc[k as keyof typeof sc])) out.push(`home.scenes#${sc.id}.${k}`);
      }
      return;
    }
    out.push(p);
  };
  walk(a, b, "");
  return out;
}
