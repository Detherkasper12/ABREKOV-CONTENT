import { z } from "zod";
import { safeUrl } from "./blocks";
import { WAITLISTS, WAITLIST_CONSENT, type WaitlistConfig, type WaitlistList } from "./waitlist";

// Everything on the site that is not a guide and not the home story: the courses (and the "learn more"
// form, which shares their shape) and the words of the navigation, the hub tiles and the course pages.
// Dima edits all of it in the admin. The code only keeps the defaults and the page addresses.

const t = (max: number) => z.string().trim().max(max).default("");

// ---------- Courses ----------

export const courseSchema = z.object({
  name: t(40), // short name: menu, hub tile, footer, admin
  title: t(120),
  description: t(300), // search engines and the hub tile
  lead: t(600),
  hidden: z.boolean().default(false), // hidden: gone from every list, and its page answers 404
  statusLabel: t(60), // e.g. "בקרוב · רשימת המתנה"
  palette: z.string().trim().max(20).default("ink"),
  wishLabel: t(120),
  button: t(60),
  consent: t(300),
  guideHref: safeUrl.default(""),
  guideLabel: t(120),
  offerEyebrow: t(60),
  offerTitle: t(160),
  offerText: t(300),
  offerButton: t(60),
  faq: t(3000), // "question | answer" per line
  topics: t(400), // "label | palette" per line, the chips on the form
});
export type Course = z.infer<typeof courseSchema>;

const DEFAULT_FAQ = [
  "מתי הקורס יוצא? | עוד אין תאריך. מי שברשימת ההמתנה יקבל הודעה ראשון, ברגע שיהיה.",
  "כמה הוא יעלה? | המחיר עוד לא נקבע. ההרשמה לרשימה חינם ולא מחייבת לכלום.",
  "מה קורה עם הפרטים שלי? | הם נשמרים רק כדי לעדכן אותך על הקורס. אפשר לבקש להימחק מהרשימה מתי שרוצים.",
].join("\n");

const SHORT_NAMES: Record<WaitlistList, string> = { "agents-course": "קורס סוכנים", "video-course": "קורס עריכת וידאו", learn: "ללמוד עוד" };

function fromCode(w: WaitlistConfig, list: WaitlistList): Course {
  return {
    name: SHORT_NAMES[list],
    title: w.title,
    description: w.description,
    lead: w.lead,
    hidden: false,
    statusLabel: list === "learn" ? "טופס · 1 דקה" : "בקרוב · רשימת המתנה",
    palette: w.palette,
    wishLabel: w.wishLabel,
    button: w.button ?? (list === "learn" ? "" : "להירשם לרשימת ההמתנה"),
    consent: w.consent ?? WAITLIST_CONSENT,
    guideHref: w.guide?.href ?? "",
    guideLabel: w.guide?.label ?? "",
    offerEyebrow: w.offer.eyebrow,
    offerTitle: w.offer.title,
    offerText: w.offer.text,
    offerButton: w.offer.button,
    faq: list === "learn" ? "" : DEFAULT_FAQ,
    topics: (w.topics ?? []).map((x) => `${x.label} | ${x.palette}`).join("\n"),
  };
}

export const DEFAULT_COURSES = Object.fromEntries(
  (Object.keys(WAITLISTS) as WaitlistList[]).map((k) => [k, fromCode(WAITLISTS[k], k)]),
) as Record<WaitlistList, Course>;

export const coursesSchema = z
  .object({
    "agents-course": courseSchema.default(DEFAULT_COURSES["agents-course"]),
    "video-course": courseSchema.default(DEFAULT_COURSES["video-course"]),
    learn: courseSchema.default(DEFAULT_COURSES.learn),
  })
  .default(DEFAULT_COURSES);

// A course as the pages use it: the code part (list, address) plus everything Dima edited.
export type LiveCourse = WaitlistConfig & { name: string; hidden: boolean; statusLabel: string; faq: { q: string; a: string }[] };

const pairs = (text: string) =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const i = l.indexOf("|");
      return i < 0 ? [l, ""] : [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    });

export function liveCourse(list: WaitlistList, c: Course): LiveCourse {
  const code = WAITLISTS[list] as WaitlistConfig;
  return {
    ...code,
    adminLabel: c.name || code.adminLabel,
    name: c.name || code.adminLabel,
    title: c.title || code.title,
    description: c.description,
    lead: c.lead,
    palette: c.palette,
    wishLabel: c.wishLabel,
    button: c.button || undefined,
    consent: c.consent || undefined,
    guide: c.guideHref && c.guideLabel ? { href: c.guideHref, label: c.guideLabel } : null,
    offer: { eyebrow: c.offerEyebrow, title: c.offerTitle, text: c.offerText, button: c.offerButton },
    topics: c.topics ? pairs(c.topics).map(([label, palette]) => ({ label, palette: palette || "ink" })) : code.topics,
    hidden: list === "learn" ? false : c.hidden,
    statusLabel: c.statusLabel,
    faq: pairs(c.faq).map(([q, a]) => ({ q, a })),
  };
}

export function liveCourses(courses: Record<WaitlistList, Course>) {
  return Object.fromEntries((Object.keys(WAITLISTS) as WaitlistList[]).map((k) => [k, liveCourse(k, courses[k] ?? DEFAULT_COURSES[k])])) as Record<WaitlistList, LiveCourse>;
}

// The courses in the order they are listed, without hidden ones and without the "learn more" form.
export const COURSE_ORDER: WaitlistList[] = ["agents-course", "video-course"];
export const visibleCourses = (all: Record<WaitlistList, LiveCourse>) => COURSE_ORDER.map((k) => all[k]).filter((c) => !c.hidden);

// ---------- Words of the site ----------

export const uiSchema = z.object({
  navGuides: t(30),
  navCourses: t(30),
  navLearn: t(30),
  navAbout: t(30),
  navHome: t(30),
  navCta: t(40), // the button in the header
  menuGuidesNote: t(60),
  menuLearnNote: t(60),
  menuAboutNote: t(60),
  communityLabel: t(40),
  hubGuidesText: t(200),
  hubLearnText: t(200),
  coursesOtherTitle: t(80),
  coursesOtherText: t(200),
  courseFaqTitle: t(60),
  courseMoreTitle: t(60),
  courseFormTitle: t(60),
  courseStateLine: t(80),
  learnPathsTitle: t(80),
  learnGuidesText: t(200),
  learnOtherTitle: t(80),
  learnOtherText: t(200),
  learnFormTitle: t(60),
});
export type SiteUi = z.infer<typeof uiSchema>;

export const DEFAULT_UI: SiteUi = {
  navGuides: "מדריכים",
  navCourses: "קורסים",
  navLearn: "ללמוד עוד",
  navAbout: "עליי",
  navHome: "בית",
  navCta: "מדריכים בחינם",
  menuGuidesNote: "חינם, בלי הרשמה",
  menuLearnNote: "מה בא לך ללמוד?",
  menuAboutNote: "מי אני ומה אני בונה",
  communityLabel: "קהילה בוואטסאפ",
  hubGuidesText: "חינם, בלי הרשמה. הפרומפטים להעתקה, הקבצים להורדה וכל השלבים.",
  hubLearnText: "תגיד לי מה מעניין אותך, וככה אדע מה לבנות קודם.",
  coursesOtherTitle: "רוצה קורס על משהו אחר?",
  coursesOtherText: "תגיד לי מה מעניין אותך. ככה אני יודע מה לבנות קודם.",
  courseFaqTitle: "מה כבר ידוע.",
  courseMoreTitle: "עוד קורסים בדרך.",
  courseFormTitle: "רשימת המתנה",
  courseStateLine: "IN PROGRESS · NO RELEASE DATE YET",
  learnPathsTitle: "איך אפשר ללמוד איתי",
  learnGuidesText: "כל מה שאני מראה באינסטגרם, צעד אחרי צעד: פרומפטים להעתקה וקבצים להורדה.",
  learnOtherTitle: "משהו אחר?",
  learnOtherText: "תגיד לי בטופס מה מעניין אותך. ככה אני יודע מה לבנות קודם.",
  learnFormTitle: "מה בא לך ללמוד?",
};
