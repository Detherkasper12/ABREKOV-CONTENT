import { notFound } from "next/navigation";
import { WaitlistPage, waitlistMetadata } from "@/components/WaitlistPage";
import { getSettings } from "@/lib/data";
import { liveCourse } from "@/lib/site-schema";

// Rendered per request from cached data (see lib/data.ts), so no page waits on the database.
export const dynamic = "force-dynamic";

const course = async () => {
  const settings = await getSettings();
  return { settings, w: liveCourse("agents-course", settings.courses["agents-course"]) };
};

export async function generateMetadata() {
  const { w } = await course();
  return w.hidden ? {} : waitlistMetadata(w);
}

export default async function AgentsWaitlistPage() {
  const { settings, w } = await course();
  if (w.hidden) notFound();
  return <WaitlistPage w={w} settings={settings} />;
}
