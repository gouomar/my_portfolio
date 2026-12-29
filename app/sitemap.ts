import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { lastUpdated } from "@/lib/last-updated";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: site.url, lastModified: lastUpdated.iso }];
}
