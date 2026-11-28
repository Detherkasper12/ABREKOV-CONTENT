"use client";

import type { ReactNode } from "react";
import { PALETTES, type PaletteKey } from "@/lib/home-schema";
import type { Course, SiteUi } from "@/lib/site-schema";
import { WAITLISTS, type WaitlistList } from "@/lib/waitlist";

// Editors for the courses (and the "learn more" form) and for the words of the navigation and the
// other pages. Nothing on the site needs code to change.

function F({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="grid gap-1">
      <span className="text-[13px] font-bold text-muted">{label}</span>
      {children}
      {hint && <span className="text-[12.5px] text-muted">{hint}</span>}
    </label>
  );
}

function input<T extends Record<string, unknown>>(obj: T, set: (p: Partial<T>) => void) {
  // eslint-disable-next-line react/display-name -- a field factory, not a component
  return (key: keyof T & string, o: { area?: boolean; rows?: number; ltr?: boolean } = {}) => {
    const props = {
      value: String(obj[key] ?? ""),
      onChange: (e: { target: { value: string } }) => set({ [key]: e.target.value } as Partial<T>),
      className: `field ${o.ltr ? "text-start" : ""}`,
      dir: o.ltr ? "ltr" : undefined,
    };
    return o.area ? <textarea rows={o.rows ?? 3} {...props} /> : <input {...props} />;
  };
}

function PalettePick({ value, onChange }: { value: string; onChange: (k: PaletteKey) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="צבעים">
      {(Object.keys(PALETTES) as PaletteKey[]).map((k) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          onClick={() => onChange(k)}
          className={`flex min-h-11 items-center gap-2 rounded-full border px-3 text-[13px] font-bold ${value === k ? "border-ink bg-ink text-bg" : "border-line"}`}
        >
          <span className="inline-flex overflow-hidden rounded-full border border-line" aria-hidden>
            <i className="block size-4" style={{ background: PALETTES[k].bg }} />
            <i className="block size-4" style={{ background: PALETTES[k].accent }} />
          </span>
          {PALETTES[k].label}
        </button>
      ))}
    </div>
  );
}

function CourseCard({ list, c, onChange }: { list: WaitlistList; c: Course; onChange: (p: Partial<Course>) => void }) {
  const text = input(c, onChange);
  const isLearn = list === "learn";
  const path = WAITLISTS[list].path;
  return (
    <details className="rounded-xl border border-line p-4" open={!isLearn}>
      <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-[15px] font-extrabold">
        {c.name || path}
        <span className="font-mono text-[12px] font-normal text-muted" dir="ltr">
          {path}
        </span>
        {c.hidden && <span className="rounded-full bg-line px-2 text-[12px]">מוסתר</span>}
      </summary>
      <div className="mt-4 grid gap-3">
        {!isLearn && (
          <label className="flex min-h-11 items-center gap-3 text-[14px] font-bold">
            <input type="checkbox" className="size-5" checked={!c.hidden} onChange={(e) => onChange({ hidden: !e.target.checked })} />
            מוצג באתר
            <span className="text-[12.5px] font-normal text-muted">כבוי: נעלם מהתפריט, מהבית ומעמוד הקורסים, והעמוד שלו לא נפתח</span>
          </label>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <F label="שם קצר" hint="בתפריט, במפת האתר ובתחתית">
            {text("name")}
          </F>
          <F label="סטטוס" hint="השורה הקטנה מעל השם, למשל: בקרוב · רשימת המתנה">
            {text("statusLabel")}
          </F>
        </div>
        <F label="כותרת העמוד">{text("title")}</F>
        <F label="פתיח" hint="מתחת לכותרת, וגם בכרטיס בעמוד הקורסים">
          {text("lead", { area: true })}
        </F>
        <F label="תיאור קצר" hint="לגוגל ולשיתוף, וגם בכרטיס במפת האתר (המשפט הראשון)">
          {text("description", { area: true, rows: 2 })}
        </F>
        <F label="צבעים">
          <PalettePick value={c.palette} onChange={(palette) => onChange({ palette })} />
        </F>
        <div className="grid gap-3 sm:grid-cols-2">
          <F label="שאלה בטופס">{text("wishLabel")}</F>
          <F label="כפתור הטופס">{text("button")}</F>
        </div>
        <F label="טקסט ההסכמה" hint="נשמר יחד עם כל הרשמה">
          {text("consent", { area: true, rows: 2 })}
        </F>
        {isLearn ? (
          <F label="נושאים לבחירה בטופס" hint={'שורה לכל נושא: "שם | צבע". צבעים: orange, maroon, paper, space, blue, ink'}>
            {text("topics", { area: true, rows: 4 })}
          </F>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <F label="המדריך החינמי: שם">{text("guideLabel")}</F>
              <F label="המדריך החינמי: קישור" hint="למשל /resources/claude-video-editing">
                {text("guideHref", { ltr: true })}
              </F>
            </div>
            <F label="שאלות ותשובות" hint={'שורה לכל שאלה: "שאלה | תשובה". ריק = בלי הסקציה'}>
              {text("faq", { area: true, rows: 4 })}
            </F>
          </>
        )}
        <fieldset className="grid gap-3 rounded-lg border border-line p-3">
          <legend className="px-1 text-[13px] font-bold text-muted">ההצעה בסוף מדריך</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <F label="שורה קטנה">{text("offerEyebrow")}</F>
            <F label="כפתור">{text("offerButton")}</F>
          </div>
          <F label="כותרת">{text("offerTitle")}</F>
          <F label="טקסט">{text("offerText", { area: true, rows: 2 })}</F>
        </fieldset>
      </div>
    </details>
  );
}

export function CoursesEditor({ courses, onChange }: { courses: Record<WaitlistList, Course>; onChange: (c: Record<WaitlistList, Course>) => void }) {
  return (
    <section className="card grid gap-3 p-5">
      <h2 className="text-[17px] font-extrabold">קורסים וטופס &quot;ללמוד עוד&quot;</h2>
      <p className="text-[13px] text-muted">כל מה שכתוב בעמודי הקורסים, בכרטיסים שלהם ובהצעה בסוף מדריך. קורס מוסתר נעלם מכל האתר.</p>
      {(Object.keys(WAITLISTS) as WaitlistList[]).map((k) => (
        <CourseCard key={k} list={k} c={courses[k]} onChange={(p) => onChange({ ...courses, [k]: { ...courses[k], ...p } })} />
      ))}
    </section>
  );
}

const UI_FIELDS: { title: string; fields: [keyof SiteUi, string, string?][] }[] = [
  {
    title: "תפריט",
    fields: [
      ["navGuides", "מדריכים"],
      ["navCourses", "קורסים"],
      ["navLearn", "ללמוד עוד"],
      ["navAbout", "עליי"],
      ["navHome", "בית", "בסרגל התחתון בטלפון"],
      ["navCta", "הכפתור בכותרת"],
      ["menuGuidesNote", "בתפריט: שורה ליד מדריכים"],
      ["menuLearnNote", "בתפריט: שורה ליד ללמוד עוד"],
      ["menuAboutNote", "בתפריט: שורה ליד עליי"],
      ["communityLabel", "שם הקהילה בתפריט ובתחתית"],
    ],
  },
  {
    title: "מפת האתר בבית",
    fields: [
      ["hubGuidesText", "טקסט בכרטיס המדריכים"],
      ["hubLearnText", "טקסט בכרטיס ללמוד עוד"],
    ],
  },
  {
    title: "עמודי הקורסים",
    fields: [
      ["coursesOtherTitle", "כרטיס אחרון: כותרת", "בעמוד הקורסים"],
      ["coursesOtherText", "כרטיס אחרון: טקסט"],
      ["courseStateLine", "שורת המצב מתחת לפתיח"],
      ["courseFormTitle", "כותרת הטופס"],
      ["courseFaqTitle", "כותרת השאלות"],
      ["courseMoreTitle", "כותרת עוד קורסים"],
    ],
  },
  {
    title: "עמוד ללמוד עוד",
    fields: [
      ["learnPathsTitle", "כותרת הדרכים"],
      ["learnGuidesText", "טקסט בכרטיס המדריכים"],
      ["learnOtherTitle", "כרטיס אחרון: כותרת"],
      ["learnOtherText", "כרטיס אחרון: טקסט"],
      ["learnFormTitle", "כותרת הטופס"],
    ],
  },
];

export function UiEditor({ ui, onChange }: { ui: SiteUi; onChange: (u: SiteUi) => void }) {
  const text = input(ui, (p) => onChange({ ...ui, ...p }));
  return (
    <section className="card grid gap-4 p-5">
      <h2 className="text-[17px] font-extrabold">מילים באתר</h2>
      <p className="text-[13px] text-muted">התפריט, הכפתורים והכותרות הקטנות בעמודים.</p>
      {UI_FIELDS.map((g) => (
        <fieldset key={g.title} className="grid gap-3 rounded-lg border border-line p-3">
          <legend className="px-1 text-[13px] font-bold text-muted">{g.title}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {g.fields.map(([k, label, hint]) => (
              <F key={k} label={label} hint={hint}>
                {text(k)}
              </F>
            ))}
          </div>
        </fieldset>
      ))}
    </section>
  );
}
