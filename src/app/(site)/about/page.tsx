/* eslint-disable @next/next/no-img-element -- the about photo is a small local or Supabase image */
import Link from "next/link";
import { ArrowIcon } from "@/components/Icons";
import { instagramUrl } from "@/components/SiteChrome";
import { SiteShell } from "@/components/SiteShell";
import { getSettings } from "@/lib/data";
import { splitLines, splitPairs } from "@/lib/home-schema";
import { paletteVars } from "@/lib/palette";

// Rendered per request from cached data (see lib/data.ts), so no page waits on the database.
export const dynamic = "force-dynamic";
export const metadata = {
  title: "עליי",
  description: "דימה אברקוב: מעצב מוצר שבונה עם AI, ומלמד איך.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const settings = await getSettings();
  const home = settings.home;
  const next = [
    { href: "/resources", label: "מדריכים", note: "חינם, בלי הרשמה", pal: "blue" },
    { href: "/courses", label: "קורסים", note: "בקרוב · רשימת המתנה", pal: "space" },
    { href: "/learn", label: "ללמוד עוד", note: "מה בא לך ללמוד?", pal: "orange" },
  ];
  return (
    <SiteShell settings={settings} current="about">
      <div className="lw">
        <section className="ab about-pg" aria-labelledby="about-h">
          {home.aboutPhoto && (
            <div className="abph">
              <img src={home.aboutPhoto} alt={settings.aboutName || "דימה אברקוב"} decoding="async" />
            </div>
          )}
          <div className="abtx">
            <span className="m">ABOUT</span>
            <h1 className="F" id="about-h">
              {home.aboutTitle}
            </h1>
            {home.aboutLine && <p className="say F">{home.aboutLine}</p>}
            {splitLines(home.aboutText).map((t, i) => (
              <p key={i} className="ap">
                {t}
              </p>
            ))}
            <dl>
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
        <nav className="about-next" aria-label="לאן עכשיו">
          <span className="m">WHERE NEXT</span>
          <ol className="crs">
            {next.map((n) => (
              <li key={n.href}>
                <Link className="path" href={n.href} style={paletteVars(n.pal)}>
                  <span className="m">{n.note}</span>
                  <b className="F">{n.label}</b>
                  <span className="go" aria-hidden>
                    <ArrowIcon />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </SiteShell>
  );
}
