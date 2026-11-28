import { Library } from "@/components/Library";
import { SiteShell } from "@/components/SiteShell";
import { Blocks, isEditPreview } from "@/components/Blocks";
import { getSettings, listPublished } from "@/lib/data";
import { ed } from "@/lib/edit";

// Rendered per request from cached data (see lib/data.ts), so no page waits on the database.
export const dynamic = "force-dynamic";
export const metadata = {
  title: "מדריכים",
  description: "כל המדריכים של ABREKOV: הפרומפטים להעתקה, הקבצים להורדה וכל השלבים. חינם, בלי הרשמה.",
  alternates: { canonical: "/resources" },
};

export default async function LibraryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const edit = await isEditPreview(searchParams);
  const [settings, resources] = await Promise.all([getSettings(), listPublished()]);
  const home = settings.home;
  return (
    <SiteShell settings={settings} current="library">
      <Blocks
        page="resources"
        layout={settings.layout}
        edit={edit}
        core={{
          head: (
      <div className="lw">
        <header className="page-h">
          <span className="m">FREE GUIDES · {String(resources.length).padStart(2, "0")}</span>
          <h1 className="F" {...ed("home.libraryTitle")}>
            {home.libraryTitle}
          </h1>
          {home.libraryText && <p {...ed("home.libraryText")}>{home.libraryText}</p>}
        </header>
      </div>
          ),
          library: (
      <div className="lw">
        <Library resources={resources} categories={settings.categories} />
      </div>
          ),
          note: (
      <div className="lw">
        <p className="note-dm">
          <i aria-hidden />
          מדריכים שנשלחים בהודעה פרטית לא מופיעים כאן. הם נפתחים רק מהקישור.
        </p>
      </div>
          ),
        }}
      />
    </SiteShell>
  );
}
