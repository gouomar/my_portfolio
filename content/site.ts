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

/** The About section, one string per paragraph. **Double stars**
 *  highlight, [term](url) links a word to its definition. */
export const about = [
  "I build AI systems and the backends under them. I focus on where they break: retrieval that misses the right source, a model that answers without one, threads that corrupt shared state.",
  "At [OCP Group](https://www.ocpgroup.ma), I built an agent that checks its own quotes before it answers, and a simulation [backtested](https://en.wikipedia.org/wiki/Backtesting) on **204 real unloadings**. On my own, I built search over a **1,969-file codebase** and a [deadlock](https://en.wikipedia.org/wiki/Deadlock_%28computer_science%29)-free scheduler in C, to understand the layers underneath.",
  "I study software engineering at [1337](https://1337.ma), and I’m looking for an international or remote internship in production AI, [RAG](https://en.wikipedia.org/wiki/Retrieval-augmented_generation) and evaluation, or backend and distributed systems.",
] as const;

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
