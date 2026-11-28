import Link from "next/link";
import { GuideRow } from "@/components/GuideRow";
import { HomeSite, SCALE_SCRIPT } from "@/components/home/HomeSite";
import { Hub } from "@/components/home/Hub";
import { Story } from "@/components/home/Story";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { Blocks, isEditPreview } from "@/components/Blocks";
import { getSettings, listPublished } from "@/lib/data";
import { ed } from "@/lib/edit";

// Rendered per request from cached data (see lib/data.ts), so no page waits on the database.
export const dynamic = "force-dynamic";
export const metadata = { alternates: { canonical: "/" } };

const HOME_GUIDES = 6;

export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const edit = await isEditPreview(searchParams);
  const [settings, resources] = await Promise.all([getSettings(), listPublished()]);
  const home = settings.home;
  const labels = new Map(settings.categories.map((c) => [c.slug, c.label]));
  const guides = resources.slice(0, HOME_GUIDES);

  return (
    <HomeSite>
      <script dangerouslySetInnerHTML={{ __html: SCALE_SCRIPT }} />
      <a className="skiplink" href="#library">
        לכל המדריכים
      </a>
      <SiteHeader settings={settings} current="home" fixed />
      <main dir="rtl" lang="he">
        <Blocks
          page="home"
          layout={settings.layout}
          edit={edit}
          core={{
            story: <Story home={home} />,
            hub: <Hub settings={settings} total={resources.length} />,
            library: (
        <section className="low" id="library" aria-labelledby="lib-h">
          <div className="lw">
            <header className="lh">
              <span className="m">FREE GUIDES · {String(resources.length).padStart(2, "0")}</span>
              <h2 className="F" id="lib-h" {...ed("home.libraryTitle")}>
                {home.libraryTitle}
              </h2>
              {home.libraryText && <p {...ed("home.libraryText")}>{home.libraryText}</p>}
            </header>
            {guides.length > 0 ? (
              <div className="rows">
                {guides.map((r, i) => (
                  <GuideRow key={r.id} r={r} index={i} tag={labels.get(r.category)} />
                ))}
              </div>
            ) : (
              <div className="empty">
                <p>המדריך הראשון בדרך.</p>
                <Link className="btn" href="/learn" style={{ marginTop: 24 }}>
                  לספר לי מה ללמד קודם
                </Link>
              </div>
            )}
            <div className="lib-more">
              <span>כל המדריכים חינם, בלי הרשמה.</span>
              <Link className="btn solid" href="/resources">
                {resources.length > guides.length ? `לכל ${resources.length} המדריכים` : "לכל המדריכים"} ←
              </Link>
            </div>
          </div>
        </section>
            ),
          }}
        />
      </main>
      <SiteFooter settings={settings} />
    </HomeSite>
  );
}
