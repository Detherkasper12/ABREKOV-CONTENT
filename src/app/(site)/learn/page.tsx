import Link from "next/link";
import { ArrowIcon } from "@/components/Icons";
import { SiteShell } from "@/components/SiteShell";
import { WaitlistForm } from "@/components/WaitlistForm";
import { waitlistMetadata } from "@/components/WaitlistPage";
import { Blocks, isEditPreview } from "@/components/Blocks";
import { getSettings, listPublished } from "@/lib/data";
import { paletteVars } from "@/lib/palette";
import { liveCourses, visibleCourses } from "@/lib/site-schema";
import { consentFor } from "@/lib/waitlist";
import { ed } from "@/lib/edit";

// Rendered per request from cached data (see lib/data.ts), so no page waits on the database.
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return waitlistMetadata(liveCourses((await getSettings()).courses).learn);
}

// "Learn more": every way to learn with Dima, each a real link (free guides, the courses in the works),
// and the interest form for anything else. Answers land in /admin/subscribers.
export default async function LearnPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const edit = await isEditPreview(searchParams);
  const [settings, guides] = await Promise.all([getSettings(), listPublished()]);
  const ui = settings.ui;
  const all = liveCourses(settings.courses);
  const w = all.learn;
  const paths = [
    { href: "/resources", palette: "blue", eyebrow: `FREE · ${String(guides.length).padStart(2, "0")} GUIDES`, title: ui.navGuides, text: ui.learnGuidesText },
    ...visibleCourses(all).map((c) => ({ href: c.path, palette: c.palette, eyebrow: c.statusLabel, title: c.name, text: c.description })),
  ];
  return (
    <SiteShell settings={settings} current="learn" paper>
      <Blocks
        page="learn"
        layout={settings.layout}
        edit={edit}
        core={{
          head: (
      <div className="lw">
        <header className="page-h">
          <span className="m">LEARN MORE</span>
          <h1 className="F" {...ed("courses.learn.title")}>
            {w.title}
          </h1>
          <p {...ed("courses.learn.lead")}>{w.lead}</p>
        </header>
      </div>
          ),
          main: (
      <div className="lw">
        <div className="lg">
          <div className="paths">
            <h2 className="F" {...ed("ui.learnPathsTitle")}>
              {ui.learnPathsTitle}
            </h2>
            <ol>
              {paths.map((p, i) => (
                <li key={p.href}>
                  <Link className="path" href={p.href} style={paletteVars(p.palette)}>
                    <span className="m">
                      {String(i + 1).padStart(2, "0")} · {p.eyebrow}
                    </span>
                    <b className="F">{p.title}</b>
                    <span className="tx">{p.text}</span>
                    <span className="go" aria-hidden>
                      <ArrowIcon />
                    </span>
                  </Link>
                </li>
              ))}
              <li>
                <a className="path other" href="#interest">
                  <span className="m">{String(paths.length + 1).padStart(2, "0")} · SOMETHING ELSE</span>
                  <b className="F" {...ed("ui.learnOtherTitle")}>
                    {ui.learnOtherTitle}
                  </b>
                  <span className="tx" {...ed("ui.learnOtherText")}>
                    {ui.learnOtherText}
                  </span>
                </a>
              </li>
            </ol>
          </div>
          <div className="box" id="interest">
            <span className="m">INTEREST FORM</span>
            <h2 className="F" {...ed("ui.learnFormTitle")}>
              {ui.learnFormTitle}
            </h2>
            <WaitlistForm list={w.list} consent={consentFor(w)} wishLabel={w.wishLabel} topics={w.topics} button={w.button} />
          </div>
        </div>
      </div>
          ),
          community: settings.telegramUrl && (
      <div className="lw">
          <p className="wa">
            רוצה רק לקבל מדריכים חדשים?{" "}
            <a href={settings.telegramUrl} target="_blank" rel="noopener noreferrer" data-track="community_click">
              {settings.home.communityTitle || ui.communityLabel}
            </a>
          </p>
      </div>
          ),
        }}
      />
    </SiteShell>
  );
}
