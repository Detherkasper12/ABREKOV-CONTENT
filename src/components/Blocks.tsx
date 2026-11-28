import type { CSSProperties, ReactNode } from "react";
import { blockLook, customHtml, resolveBlocks, type Layout, type PageKey } from "@/lib/layout";

// A page as its list of blocks, in the order and look saved on the canvas editor. `core` holds the
// page's own sections by id. A hidden block is left out, except in the editor's preview (?edit=1),
// where it is kept in the page (and hidden) so the editor can show it again without a reload.
export function Blocks({ page, layout, core, edit = false }: { page: PageKey; layout?: Layout; core: Record<string, ReactNode>; edit?: boolean }) {
  const list = resolveBlocks(page, layout);
  return (
    <div className="blks" data-blocks={page}>
      {list.map((b) => {
        if (b.hidden && !edit) return null;
        if (b.kind === "core" && !core[b.id]) return null;
        const { cls, vars, align } = blockLook(b);
        const props = { className: cls, "data-block": b.id, "data-kind": b.kind, "data-align": align, hidden: b.hidden || undefined, style: vars as CSSProperties };
        if (b.kind === "core") return <div key={b.id} {...props}>{core[b.id]}</div>;
        return <div key={b.id} {...props} dangerouslySetInnerHTML={{ __html: customHtml(b) }} />;
      })}
    </div>
  );
}

// The editor loads each page with ?edit=1.
export async function isEditPreview(searchParams?: Promise<Record<string, string | string[] | undefined>>) {
  return (await searchParams)?.edit === "1";
}
