import Link from "next/link";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/settings-schema";
import { liveCourses, visibleCourses } from "@/lib/site-schema";
import { SiteMenu, type MenuItem } from "./SiteMenu";
import { SiteSound } from "./SiteSound";
import { ed } from "@/lib/edit";

// Menu colours per section, the same ones the home story uses. The words come from the admin.
export const MENU_COLORS: Record<string, { c: string; ci: string }> = {
  "/resources": { c: "#D6FF3A", ci: "#0B0B0B" },
  "/agents": { c: "#695AC6", ci: "#EFEDE8" },
  "/video-editing": { c: "#FFD7D8", ci: "#86242C" },
  "/learn": { c: "#FD572A", ci: "#0B0B0B" },
  "/about": { c: "#EFEDE8", ci: "#0B0B0B" },
};
// (Kept here, not in SiteMenu: a value imported from a client module is only a reference on the server.)

export function instagramUrl(handle: string) {
  return `https://www.instagram.com/${handle.replace(/^@/, "")}/`;
}

export type NavKey = "home" | "library" | "courses" | "agents" | "learn" | "about" | "";

// The map of the site in the menu: guides, the visible courses, learn more, about.
function siteMap(s: SiteSettings): MenuItem[] {
  const ui = s.ui;
  const tint = (href: string) => MENU_COLORS[href] ?? { c: "#EFEDE8", ci: "#0B0B0B" };
  return [
    { href: "/resources", label: ui.navGuides, note: ui.menuGuidesNote, ...tint("/resources") },
    ...visibleCourses(liveCourses(s.courses)).map((c) => ({ href: c.path, label: c.name, note: c.statusLabel, ...tint(c.path) })),
    { href: "/learn", label: ui.navLearn, note: ui.menuLearnNote, ...tint("/learn") },
    { href: "/about", label: ui.navAbout, note: ui.menuAboutNote, ...tint("/about") },
  ];
}

// One header for every public page. On the home story it is fixed and takes the colours of the scene
// under it (`fixed`). A link-only guide gets a quiet version: the logo and one way back into the site.
export function SiteHeader({ settings: given, current = "", fixed = false, quiet = false }: { settings?: SiteSettings; current?: NavKey; fixed?: boolean; quiet?: boolean }) {
  const settings = given ?? DEFAULT_SETTINGS;
  const ui = settings.ui;
  const extra = [
    given?.instagramHandle && { label: "Instagram", url: instagramUrl(given.instagramHandle) },
    given?.telegramUrl && { label: ui.communityLabel, url: given.telegramUrl },
  ].filter(Boolean) as { label: string; url: string }[];
  const dock = [
    { href: "/", label: ui.navHome },
    { href: "/resources", label: ui.navGuides },
    { href: "/courses", label: ui.navCourses },
  ];
  const cur = (k: NavKey) => (k === current ? { "aria-current": "page" as const } : {});
  return (
    <header className={`top${fixed ? " fx" : ""}`} data-top>
      <div className="in">
        <Link className="logo" href="/" aria-label="abrekov, לדף הבית">
          abrekov
        </Link>
        {quiet ? (
          <span className="hb">
            <SiteSound />
            <Link className="back" href="/">
              יש עוד באתר ←
            </Link>
          </span>
        ) : (
          <>
            <nav aria-label="ניווט ראשי">
              <Link href="/resources" {...cur("library")} {...ed("ui.navGuides")}>
                {ui.navGuides}
              </Link>
              <Link href="/courses" {...cur("courses")} {...ed("ui.navCourses")}>
                {ui.navCourses}
              </Link>
              <Link href="/learn" {...cur("learn")} {...ed("ui.navLearn")}>
                {ui.navLearn}
              </Link>
              <Link href="/about" {...cur("about")} {...ed("ui.navAbout")}>
                {ui.navAbout}
              </Link>
            </nav>
            <span className="hb">
              <SiteSound />
              <Link className="tk" href="/resources" {...ed("ui.navCta")}>
                {ui.navCta}
              </Link>
              <SiteMenu items={siteMap(settings)} dock={dock} extra={extra} />
            </span>
          </>
        )}
      </div>
    </header>
  );
}

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const ui = settings.ui;
  const links = [
    settings.instagramHandle && { label: "Instagram", url: instagramUrl(settings.instagramHandle) },
    settings.telegramUrl && { label: ui.communityLabel, url: settings.telegramUrl },
    settings.portfolioUrl && { label: "פורטפוליו", url: settings.portfolioUrl },
    settings.contactEmail && { label: settings.contactEmail, url: `mailto:${settings.contactEmail}` },
    ...settings.socials,
  ].filter(Boolean) as { label: string; url: string }[];
  return (
    <footer className="ft">
      <div className="lw">
        <div className="ftxt" aria-hidden>
          abrekov
        </div>
        <div className="fl">
          <nav aria-label="ניווט תחתון">
            <Link href="/resources" {...ed("ui.navGuides")}>
              {ui.navGuides}
            </Link>
            <Link href="/courses" {...ed("ui.navCourses")}>
              {ui.navCourses}
            </Link>
            {visibleCourses(liveCourses(settings.courses)).map((c) => (
              <Link key={c.list} href={c.path} {...ed(`courses.${c.list}.name`)}>
                {c.name}
              </Link>
            ))}
            <Link href="/learn" {...ed("ui.navLearn")}>
              {ui.navLearn}
            </Link>
            <Link href="/about" {...ed("ui.navAbout")}>
              {ui.navAbout}
            </Link>
            {links.map((l) => (
              <a key={l.url} href={l.url} target={l.url.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer">
                <bdi>{l.label}</bdi>
              </a>
            ))}
          </nav>
          {settings.instagramHandle && <span className="m">@{settings.instagramHandle}</span>}
        </div>
      </div>
    </footer>
  );
}
