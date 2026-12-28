/**
 * Everything the site says, in one place, so
 * the page and its link previews never drift apart.
 */
export const site = {
  name: "Omar Gourragui",
  role: "Software Engineer | Systems & AI",
  tagline:
    "I design systems that stay reliable when things get messy.",
  description:
    "Retrieval, evaluation and backend systems, designed around how they fail and measured to check that they hold.",
  email: "gomar@student.1337.ma",
  /** Canonical URL — set NEXT_PUBLIC_SITE_URL on Vercel; this is the fallback. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.gouomar.me",
  socials: {
    github: "https://github.com/gouomar",
    linkedin: "https://www.linkedin.com/in/gourragui-omar-a8879531a/",
  },
  /** This site's own code. */
  source: "https://github.com/gouomar/my_portfolio",
  nav: [
    { id: "about", label: "About" },
    { id: "experience", label: "Experience" },
    { id: "work", label: "Selected work" },
    { id: "other", label: "Other projects" },
    { id: "education", label: "Education" },
  ],
} as const;

export const otherProjects = [
  {
    name: "MedicAtlas",
    blurb: "unified health history from scanned medical reports",
  },
  {
    name: "Arabic OCR",
    blurb: "a CNN built from scratch for handwritten Arabic letters",
  },
] as const;

export const education = [
  { school: "1337 / UM6P — Systems Programming", period: "2025–present" },
  { school: "CPGE MP — Maths & Physics", period: "2023–2025" },
] as const;
