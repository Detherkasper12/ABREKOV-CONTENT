import type { Metadata } from "next";
import { PlusIcon } from "./Icons";
import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";
import { Stars } from "@/components/Stars";
import { WaitlistForm } from "@/components/WaitlistForm";
import { paletteVars } from "@/lib/palette";
import type { SiteSettings } from "@/lib/settings-schema";
import { liveCourses, visibleCourses, type LiveCourse } from "@/lib/site-schema";
import { consentFor, type WaitlistConfig } from "@/lib/waitlist";
import { ArrowIcon } from "./Icons";
import { ed } from "@/lib/edit";
import { Blocks } from "./Blocks";

// Course pages are reached from Instagram DM funnels, so they stay out of search.
export function waitlistMetadata(w: WaitlistConfig): Metadata {
  return {
    title: w.title,
    description: w.description,
    robots: w.isPublic ? undefined : { index: false, follow: false },
    alternates: { canonical: w.path },
    openGraph: { title: w.title, description: w.description },
  };
}

// The FAQ is honest about the state of the course (no date, no price yet); Dima edits it per course.
export function WaitlistPage({ w, settings, edit = false }: { w: LiveCourse; settings: SiteSettings; edit?: boolean }) {
  const ui = settings.ui;
  const others = visibleCourses(liveCourses(settings.courses)).filter((o) => o.list !== w.list);
  return (
    <SiteShell settings={settings} current="courses">
      <Blocks
        page={w.list === "agents-course" ? "agents" : "video-editing"}
        layout={settings.layout}
        edit={edit}
        core={{
          hero: (
      <section className="wl-hero" style={paletteVars(w.palette)}>
        {w.palette === "space" && <Stars />}
        <div className="lw wlg">
          <div>
            <nav className="crumbs" aria-label="פירורי לחם">
              <Link href="/courses">{ui.navCourses}</Link>
              <span aria-hidden>/</span>
              <span className="m">COURSE · WAITLIST</span>
            </nav>
            <h1 className="F" {...ed(`courses.${w.list}.title`)}>
              {w.title}
            </h1>
            <p className="sub" {...ed(`courses.${w.list}.lead`)}>
              {w.lead}
            </p>
            <div className="stat">
              <i aria-hidden />
              <span className="m" {...ed("ui.courseStateLine")}>
                {ui.courseStateLine}
              </span>
            </div>
            {w.guide && (
              <p className="wl-guide">
                עוד לא קראת את המדריך החינמי? <Link href={w.guide.href}>{w.guide.label}</Link>
              </p>
            )}
          </div>
          <div className="wcard">
            <span className="m">JOIN THE WAITLIST</span>
            <h2 className="F" {...ed("ui.courseFormTitle")}>
              {ui.courseFormTitle}
            </h2>
            <WaitlistForm list={w.list} wishLabel={w.wishLabel} consent={consentFor(w)} button={w.button ?? "להירשם לרשימת ההמתנה"} />
          </div>
        </div>
      </section>
          ),
          faq: w.faq.length > 0 && (
      <section className="lw faq" aria-labelledby="faq-h">
        <span className="m">QUESTIONS</span>
        <h2 className="F" id="faq-h" {...ed("ui.courseFaqTitle")}>
          {ui.courseFaqTitle}
        </h2>
        <div className="qa" {...ed(`courses.${w.list}.faq`, false)}>
          {w.faq.map((f, i) => (
            <details key={i} open={i === 0}>
              <summary>
                {f.q}
                <span className="pl" aria-hidden>
                  <PlusIcon />
                </span>
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>
          ),
          more: others.length > 0 && (
        <section className="lw wl-more" aria-labelledby="more-h">
          <span className="m">MORE COURSES</span>
          <h2 className="F" id="more-h" {...ed("ui.courseMoreTitle")}>
            {ui.courseMoreTitle}
          </h2>
          <ol className="crs">
            {others.map((o) => (
              <li key={o.list}>
                <Link className="path" href={o.path} style={paletteVars(o.palette)}>
                  <span className="m">{o.statusLabel}</span>
                  <b className="F">{o.title}</b>
                  <span className="go" aria-hidden>
                    <ArrowIcon />
                  </span>
                </Link>
              </li>
            ))}
            <li>
              <Link className="path ghost" href="/courses">
                <span className="m">ALL COURSES</span>
                <b className="F">{ui.navCourses}</b>
              </Link>
            </li>
          </ol>
        </section>
          ),
        }}
      />
    </SiteShell>
  );
}
