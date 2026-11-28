/* eslint-disable @next/next/no-img-element -- the about photo is a small local or Supabase image */
import Link from "next/link";
import { ArrowIcon } from "@/components/Icons";
import { instagramUrl } from "@/components/SiteChrome";
import { SiteShell } from "@/components/SiteShell";
import { Blocks, isEditPreview } from "@/components/Blocks";
import { getSettings } from "@/lib/data";
import { splitLines, splitPairs } from "@/lib/home-schema";
import { paletteVars } from "@/lib/palette";
import { ed } from "@/lib/edit";

// Rendered per request from cached data (see lib/data.ts), so no page waits on the database.
export const dynamic = "force-dynamic";
export const metadata = {
  title: "עליי",
  description: "דימה אברקוב: מעצב מוצר שבונה עם AI, ומלמד איך.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const edit = await isEditPreview(searchParams);
  const settings = await getSettings();
  const home = settings.home;
  const ui = settings.ui;
  const next = [
    { href: "/resources", label: ui.navGuides, note: ui.menuGuidesNote, pal: "blue", k: "navGuides" },
    { href: "/courses", label: ui.navCourses, note: settings.courses["agents-course"].statusLabel, pal: "space", k: "navCourses" },
    { href: "/learn", label: ui.navLearn, note: ui.menuLearnNote, pal: "orange", k: "navLearn" },
  ];
  return (
    <SiteShell settings={settings} current="about">
      <Blocks
        page="about"
        layout={settings.layout}
        edit={edit}
        core={{
          intro: (
      <div className="lw">
        <section className="ab about-pg" aria-labelledby="about-h">
          {home.aboutPhoto && (
            <div className="abph">
              <img src={home.aboutPhoto} alt={settings.aboutName || "דימה אברקוב"} decoding="async" />
            </div>
          )}
          <div className="abtx">
            <span className="m">ABOUT</span>
            <h1 className="F" id="about-h" {...ed("home.aboutTitle")}>
              {home.aboutTitle}
            </h1>
            {home.aboutLine && (
              <p className="say F" {...ed("home.aboutLine")}>
                {home.aboutLine}
              </p>
            )}
            {splitLines(home.aboutText).map((t, i) => (
              <p key={i} className="ap" {...ed("home.aboutText", false)}>
                {t}
              </p>
            ))}
            <dl {...ed("home.aboutRows", false)}>
              {splitPairs(home.aboutRows).map((r, i) => (
                <div key={i}>
                  <dt className="m">{r.label}</dt>
                  <dd>{r.value}</dd>
                </div>
              ))}
              {settings.instagramHandle && (
                <div>
                  <dt className="m">WHERE</dt>
                  <dd>
                    <a className="ltr" href={instagramUrl(settings.instagramHandle)} target="_blank" rel="noopener noreferrer">
                      @{settings.instagramHandle}
                    </a>{" "}
                    באינסטגרם
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </section>
      </div>
          ),
          next: (
      <div className="lw">
        <nav className="about-next" aria-label="לאן עכשיו">
          <span className="m">WHERE NEXT</span>
          <ol className="crs">
            {next.map((n) => (
              <li key={n.href}>
                <Link className="path" href={n.href} style={paletteVars(n.pal)}>
                  <span className="m">{n.note}</span>
                  <b className="F" {...ed(`ui.${n.k}`)}>
                    {n.label}
                  </b>
                  <span className="go" aria-hidden>
                    <ArrowIcon />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </div>
          ),
        }}
      />
    </SiteShell>
  );
}
