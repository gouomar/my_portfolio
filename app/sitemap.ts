import type { MetadataRoute } from "next";
import { lastUpdated } from "@/lib/last-updated";
import { getAllCaseStudies } from "@/lib/case-studies";
import { site } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: site.url, lastModified: lastUpdated.iso },
    ...getAllCaseStudies().map((study) => ({
      url: `${site.url}/work/${study.slug}`,
      lastModified: lastUpdated.iso,
    })),
  ];
}
