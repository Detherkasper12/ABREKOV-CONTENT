/* eslint-disable @next/next/no-img-element -- the about photo is a small local or Supabase image */
import Link from "next/link";
import { paletteVars } from "@/lib/palette";
import type { SiteSettings } from "@/lib/settings-schema";
import { liveCourses, visibleCourses } from "@/lib/site-schema";
import { ArrowIcon } from "../Icons";
import { ed } from "@/lib/edit";

const n2 = (n: number) => String(n).padStart(2, "0");

// The map of the site under the home story: every section is a tile that leads to its own page.
// A tile says what is there now ("זמין") and what is still coming ("בקרוב").
export function Hub({ settings, total }: { settings: SiteSettings; total: number }) {
  const home = settings.home;
  const ui = settings.ui;
  const all = liveCourses(settings.courses);
  const courses = visibleCourses(all);
  return (
    <section className="low" id="hub" aria-labelledby="hub-h">
      <div className="lw">
        <header className="lh">
          <span className="m">SITE MAP · {n2(3 + courses.length + (settings.telegramUrl ? 1 : 0))} SECTIONS</span>
          <h2 className="F" id="hub-h" {...ed("home.hubTitle")}>
            {home.hubTitle}
          </h2>
          {home.hubText && <p {...ed("home.hubText")}>{home.hubText}</p>}
        </header>
        <div className="hub">
          <Link className="ht ht-g" href="/resources" style={paletteVars("blue")}>
            <span className="st m">
              <i aria-hidden /> זמין · {n2(total)} GUIDES
            </span>
            <b className="F" {...ed("ui.navGuides")}>
              {ui.navGuides}
            </b>
            {ui.hubGuidesText && (
              <span className="tx" {...ed("ui.hubGuidesText")}>
                {ui.hubGuidesText}
              </span>
            )}
            <span className="go" aria-hidden>
              <ArrowIcon />
            </span>
          </Link>
          {courses.map((c) => (
            <Link key={c.list} className="ht" href={c.path} style={paletteVars(c.palette)} {...ed(`courses.${c.list}`, false)}>
              <span className="st m soon">
                <i aria-hidden /> {c.statusLabel}
              </span>
              <b className="F">{c.name}</b>
              {c.description && <span className="tx">{c.description.split(".")[0]}.</span>}
              <span className="go" aria-hidden>
                <ArrowIcon />
              </span>
            </Link>
          ))}
          <Link className="ht" href="/learn" style={paletteVars("orange")}>
            <span className="st m">
              <i aria-hidden /> {all.learn.statusLabel}
            </span>
            <b className="F" {...ed("ui.navLearn")}>
              {ui.navLearn}
            </b>
            {ui.hubLearnText && (
              <span className="tx" {...ed("ui.hubLearnText")}>
                {ui.hubLearnText}
              </span>
            )}
            <span className="go" aria-hidden>
              <ArrowIcon />
            </span>
          </Link>
          {settings.telegramUrl && (
            <a className="ht ht-c" href={settings.telegramUrl} target="_blank" rel="noopener noreferrer" data-track="community_click" style={paletteVars("ink")}>
              <span className="st m">
                <i aria-hidden /> WHATSAPP
              </span>
              <b className="F" {...ed("home.communityTitle")}>
                {home.communityTitle}
              </b>
              {home.communityText && (
                <span className="tx" {...ed("home.communityText")}>
                  {home.communityText}
                </span>
              )}
              <span className="go" aria-hidden>
                <ArrowIcon />
              </span>
            </a>
          )}
          <Link className="ht ht-a" href="/about" style={paletteVars("paper")}>
            {home.aboutPhoto && <img src={home.aboutPhoto} alt="" decoding="async" />}
            <span className="st m">ABOUT</span>
            <b className="F" {...ed("home.aboutTitle")}>
              {home.aboutTitle}
            </b>
            {home.aboutLine && (
              <span className="tx" {...ed("home.aboutLine")}>
                {home.aboutLine}
              </span>
            )}
            <span className="go" aria-hidden>
              <ArrowIcon />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
