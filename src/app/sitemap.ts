import type { MetadataRoute } from "next";
import { getCourses, listPublished } from "@/lib/data";
import { visibleCourses } from "@/lib/site-schema";
import { siteUrl } from "@/lib/email";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [resources, courses] = await Promise.all([listPublished(), getCourses()]);
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/resources`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/courses`, changeFrequency: "monthly", priority: 0.7 },
    ...visibleCourses(courses).map((c) => ({ url: `${base}${c.path}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    { url: `${base}/learn`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.5 },
    ...resources.map((r) => ({ url: `${base}/resources/${r.slug}`, lastModified: r.updatedAt, priority: 0.8 })),
  ];
}
