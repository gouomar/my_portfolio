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

/**
 * Work done with a team. Each step is one part of the system, in the order
 * data moves through it. **Double stars** highlight a number. Keep client names, amounts and operational data out of here.
 */
export const experience = [
  {
    company: "OCP Group",
    title: "AI Product Engineer, AgentX program",
    period: "Sep – Nov 2026",
    summary:
      "Selected from **345 applications**. We built the contracts and logistics platform for the raw-materials procurement team and pitched it live to OCP management. Nothing the model reads is saved until a person approves it.",
    scope:
      "My part: the agent’s retrieval and quote checks, the simulation and forecasts, planning re-imports, and most of the interface. The backend passes **508 tests**.",
    steps: [
      {
        name: "Extract",
        detail:
          "Contracts can contradict themselves or hide instructions to the model. As a team, we scored versions on the same 6 test contracts: field accuracy rose from **94.7% to 100%**, and planted traps that worked fell from **2 of 3 to none**.",
      },
      {
        name: "Retrieve",
        detail:
          "Questions rarely use the contract’s words, or even its language. An Arabic question finds the matching clause in a Chinese contract, **ranked first**. Weak matches never reach the model.",
      },
      {
        name: "Verify",
        detail:
          "Code checks each quote against its source and drops any it can’t find. The agent handled **8 of 8** test questions correctly, including one with no answer, in a median of **2.1 s**.",
      },
      {
        name: "Simulate",
        detail:
          "A queue simulation tries about **250 schedule changes** in 160 ms and proposes the best one. Backtested on **204 real unloadings**, its median error is 1.0 day.",
      },
    ],
    stack: ["Python", "FastAPI", "PostgreSQL", "pgvector", "Next.js"],
  },
] as const;

/** The About section, one string per paragraph. **Double stars**
 *  highlight, [term](url) links a word to its definition. */
export const about = [
  "I build AI systems and the backends under them. I focus on where they break: retrieval that misses the right source, a model that answers without one, threads that corrupt shared state.",
  "At [OCP Group](https://www.ocpgroup.ma), I built an agent that checks its own quotes before it answers, and a simulation [backtested](https://en.wikipedia.org/wiki/Backtesting) on **204 real unloadings**. On my own, I built search over a **1,969-file codebase** and a [deadlock](https://en.wikipedia.org/wiki/Deadlock_%28computer_science%29)-free scheduler in C, to understand the layers underneath.",
  "I study software engineering at [1337](https://1337.ma), and I’m looking for an international or remote internship in production AI, [RAG](https://en.wikipedia.org/wiki/Retrieval-augmented_generation) and evaluation, or backend and distributed systems.",
] as const;

export const project = {
  name: "Codebase RAG",
  repo: "https://github.com/gouomar/Rag",
  text: "Ask a question about the 1,969-file vLLM codebase and get an answer with the exact places it came from. All on a laptop CPU, with no paid API. Built from scratch: a chunker that cuts at functions, BM25 ranking, hybrid search, an index that updates **only what changed**, a CLI and an HTTP API.",
  stack: ["Python", "BM25", "MiniLM", "Qwen3-0.6B", "FastAPI"],
};

export const otherProjects = [
  {
    name: "Call Me Maybe",
    blurb: "constrained decoding for a 0.6B language model. It blocks every token that would break the format, so each function call it returns is valid JSON.",
    repo: "https://github.com/gouomar/call_me_maybe",
  },
  {
    name: "Arabic OCR",
    blurb: "a CNN for the 28 handwritten Arabic letters. A confusion matrix on held-out images shows which ones it mixes up.",
    repo: "https://github.com/gouomar/Arabic_OCR",
  },
  {
    name: "Codexion",
    blurb: "a thread scheduler in C that cannot deadlock. ThreadSanitizer found no data races across thousands of stress runs.",
    repo: "https://github.com/gouomar/codexion",
  },
] as const;

export const education = [
  { school: "1337 Coding School", detail: "Software engineering, 42 Network", period: "2025–present" },
  { school: "CPGE, MP track", detail: "Mathematics and physics", period: "2023–2025" },
] as const;
