import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { Editor } from "./Editor";
import "./editor.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Визуальный редактор · ABREKOV", robots: { index: false, follow: false } };

// Full screen, outside the admin panel layout: the canvas needs the whole window.
export default async function EditorPage() {
  await requireAdmin();
  return <Editor initial={await getSettings()} />;
}
