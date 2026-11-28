/* eslint-disable @next/next/no-img-element -- the about photo is a small local or Supabase image */
import Link from "next/link";
import { paletteVars } from "@/lib/palette";
import type { SiteSettings } from "@/lib/settings-schema";
import { WAITLISTS } from "@/lib/waitlist";
import { ArrowIcon } from "../Icons";

const n2 = (n: number) => String(n).padStart(2, "0");

// The map of the site under the home story: every section is a tile that leads to its own page.
// A tile says what is there now ("זמין") and what is still coming ("בקרוב").
export function Hub({ settings, total }: { settings: SiteSettings; total: number }) {
  const home = settings.home;
  const courses = [WAITLISTS["agents-course"], WAITLISTS["video-course"]];
  return (
    <section className="low" id="hub" aria-labelledby="hub-h">
      <div className="lw">
        <header className="lh">
          <span className="m">SITE MAP · {n2(5 + (settings.telegramUrl ? 1 : 0))} SECTIONS</span>
          <h2 className="F" id="hub-h">
            {home.hubTitle}
          </h2>
          {home.hubText && <p>{home.hubText}</p>}
        </header>
        <div className="hub">
          <Link className="ht ht-g" href="/resources" style={paletteVars("blue")}>
            <span className="st m">
              <i aria-hidden /> זמין · {n2(total)} GUIDES
            </span>
            <b className="F">מדריכים</b>
            <span className="tx">חינם, בלי הרשמה. הפרומפטים להעתקה, הקבצים להורדה וכל השלבים.</span>
            <span className="go" aria-hidden>
              <ArrowIcon />
            </span>
          </Link>
          {courses.map((c) => (
            <Link key={c.list} className="ht" href={c.path} style={paletteVars(c.palette)}>
              <span className="st m soon">
                <i aria-hidden /> בקרוב · רשימת המתנה
              </span>
              <b className="F">{c.adminLabel}</b>
              <span className="tx">{c.description.split(".")[0]}.</span>
              <span className="go" aria-hidden>
                <ArrowIcon />
              </span>
            </Link>
          ))}
          <Link className="ht" href="/learn" style={paletteVars("orange")}>
            <span className="st m">
              <i aria-hidden /> טופס · 1 דקה
            </span>
            <b className="F">ללמוד עוד</b>
            <span className="tx">תגיד לי מה מעניין אותך, וככה אדע מה לבנות קודם.</span>
            <span className="go" aria-hidden>
              <ArrowIcon />
            </span>
          </Link>
          {settings.telegramUrl && (
            <a className="ht ht-c" href={settings.telegramUrl} target="_blank" rel="noopener noreferrer" data-track="community_click" style={paletteVars("ink")}>
              <span className="st m">
                <i aria-hidden /> WHATSAPP
              </span>
              <b className="F">{home.communityTitle}</b>
              {home.communityText && <span className="tx">{home.communityText}</span>}
              <span className="go" aria-hidden>
                <ArrowIcon />
              </span>
            </a>
          )}
          <Link className="ht ht-a" href="/about" style={paletteVars("paper")}>
            {home.aboutPhoto && <img src={home.aboutPhoto} alt="" decoding="async" />}
            <span className="st m">ABOUT</span>
            <b className="F">{home.aboutTitle}</b>
            {home.aboutLine && <span className="tx">{home.aboutLine}</span>}
            <span className="go" aria-hidden>
              <ArrowIcon />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
