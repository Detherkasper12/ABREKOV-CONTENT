import Link from "next/link";
import { ArrowIcon } from "@/components/Icons";
import { SiteShell } from "@/components/SiteShell";
import { getSettings } from "@/lib/data";
import { paletteVars } from "@/lib/palette";
import { liveCourses, visibleCourses } from "@/lib/site-schema";

// Rendered per request from cached data (see lib/data.ts), so no page waits on the database.
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const { home } = await getSettings();
  const title = home.coursesTitle.replace(/\.$/, "") || "קורסים";
  return { title, description: home.coursesText, alternates: { canonical: "/courses" } };
}

// Every course has its own pre-registration page. Nothing here is for sale yet, so each card says so.
export default async function CoursesPage() {
  const settings = await getSettings();
  const home = settings.home;
  const ui = settings.ui;
  const COURSES = visibleCourses(liveCourses(settings.courses));
  return (
    <SiteShell settings={settings} current="courses" paper>
      <div className="lw">
        <header className="page-h">
          <span className="m">COURSES · {String(COURSES.length).padStart(2, "0")} IN PROGRESS</span>
          <h1 className="F">{home.coursesTitle}</h1>
          {home.coursesText && <p>{home.coursesText}</p>}
        </header>
        <ol className="crs">
          {COURSES.map((c, i) => (
            <li key={c.list}>
              <Link className="path" href={c.path} style={paletteVars(c.palette)}>
                <span className="m">
                  {String(i + 1).padStart(2, "0")} · {c.statusLabel}
                </span>
                <b className="F">{c.title}</b>
                {c.lead && <span className="tx">{c.lead}</span>}
                {c.guide && <span className="gd-note">המדריך החינמי: {c.guide.label}</span>}
                <span className="go" aria-hidden>
                  <ArrowIcon />
                </span>
              </Link>
            </li>
          ))}
          <li>
            <Link className="path other" href="/learn">
              <span className="m">{String(COURSES.length + 1).padStart(2, "0")} · SOMETHING ELSE</span>
              <b className="F">{ui.coursesOtherTitle}</b>
              <span className="tx">{ui.coursesOtherText}</span>
            </Link>
          </li>
        </ol>
      </div>
    </SiteShell>
  );
}
