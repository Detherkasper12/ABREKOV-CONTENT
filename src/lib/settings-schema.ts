import { z } from "zod";
import { safeUrl } from "./blocks";
import { DEFAULT_HOME, homeSchema } from "./home-schema";
import { DEFAULT_COURSES, DEFAULT_UI, coursesSchema, uiSchema } from "./site-schema";
import { layoutSchema } from "./layout";

const text = (max: number) => z.string().trim().max(max).default("");

export const settingsSchema = z.object({
  heroTitle: text(160),
  heroText: text(600),
  instagramHandle: text(60),
  portfolioUrl: safeUrl.default(""),
  contactEmail: z.union([z.literal(""), z.email().max(254)]).default(""),
  aboutName: text(80),
  aboutText: text(1200),
  collabTitle: text(160),
  collabText: text(600),
  collabButton: text(60),
  resourceCtaTitle: text(160),
  resourceCtaText: text(600),
  resourceCtaButton: text(60),
  memberTitle: text(160),
  memberText: text(600),
  memberButton: text(60),
  telegramUrl: safeUrl.default(""),
  telegramTitle: text(160),
  telegramText: text(400),
  telegramButton: text(60),
  telegramPerks: text(400),
  telegramNote: text(160),
  newsletterEnabled: z.boolean().default(false),
  newsletterTitle: text(160),
  newsletterText: text(400),
  categories: z
    .array(
      z.object({
        slug: z.string().trim().regex(/^[a-z0-9-]{1,30}$/, "מזהה קטגוריה: אותיות לטיניות קטנות, ספרות ומקף"),
        label: z.string().trim().min(1).max(40),
      }),
    )
    .max(30)
    .default([]),
  socials: z
    .array(z.object({ label: z.string().trim().min(1).max(40), url: safeUrl }))
    .max(10)
    .default([]),
  // The home page story and the sections under it, edited in /admin/settings.
  home: homeSchema.default(DEFAULT_HOME),
  // The courses and the "learn more" form, and the words of the navigation and the other pages.
  courses: coursesSchema,
  ui: uiSchema.default(DEFAULT_UI),
  // The order and look of each page's blocks, edited on the canvas (/admin/editor).
  layout: layoutSchema.default({}),
});

export type SiteSettings = z.infer<typeof settingsSchema>;

// Defaults hold only facts Dima supplied. Contact email and portfolio stay empty
// until he fills them in /admin/settings; empty fields are hidden on the site.
export const DEFAULT_SETTINGS: SiteSettings = {
  heroTitle: "כלים, פרומפטים ומדריכים שחוסכים לך שעות עבודה",
  heroText: "למעצבים, מפתחים ויוצרים שעובדים עם AI. כל משאב מהפוסטים של ‎@abrekov.design, מוכן להעתקה, בחינם ובלי הרשמה.",
  instagramHandle: "abrekov.design",
  portfolioUrl: "",
  contactEmail: "",
  aboutName: "Dima Abrekov",
  aboutText: "אני מעצב ובונה מוצרים דיגיטליים. אני עובד עם עיצוב אתרים, UI/UX, AI, פיתוח ואוטומציות, ומשתף פה את הכלים שאני משתמש בהם.",
  collabTitle: "יש לך פרויקט?",
  collabText: "אתרים, ממשקים, מוצרים דיגיטליים ואוטומציות עם AI. ספר לי מה אתה בונה.",
  collabButton: "בוא נדבר",
  resourceCtaTitle: "צריך אתר או מוצר דיגיטלי משלך?",
  resourceCtaText: "אני מעצב ומפתח אתרים ומוצרים דיגיטליים. יש לך רעיון? בוא נדבר.",
  resourceCtaButton: "בוא נדבר",
  memberTitle: "רוצה גישה מלאה ליותר מ־100 מדריכים?",
  memberText: "מנוי: ‎$25 לחודש. כתוב לי בצ'אט ואסביר איך מצטרפים.",
  memberButton: "לכתוב לי בצ'אט",
  telegramUrl: "https://chat.whatsapp.com/CV9HL7lo9pRJPZrXU1enMY",
  telegramTitle: "הכי טוב קורה בקהילה שלנו",
  telegramText: "מה שלא נכנס לאתר ולפוסטים, מחכה לך שם, בחינם.",
  telegramButton: "להצטרפות לקהילה",
  telegramPerks: "טיפים וכלים חדשים כל יום\nפרומפטים מוכנים להעתקה\nקורסים ומדריכים בחינם",
  telegramNote: "לחיצה אחת בוואטסאפ, ואפשר לצאת בכל רגע",
  newsletterEnabled: false,
  newsletterTitle: "רוצה לקבל כלים ומדריכים חדשים?",
  newsletterText: "מייל קצר כשעולה משאב חדש. בלי ספאם, אפשר לבטל בכל רגע.",
  categories: [
    { slug: "ai", label: "AI" },
    { slug: "design", label: "עיצוב" },
    { slug: "development", label: "פיתוח" },
    { slug: "tools", label: "כלים" },
    { slug: "templates", label: "תבניות" },
  ],
  socials: [],
  home: DEFAULT_HOME,
  courses: DEFAULT_COURSES,
  ui: DEFAULT_UI,
  layout: {},
};
