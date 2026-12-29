import { lastUpdated } from "@/lib/last-updated";
import { site } from "@/content/site";

export function Footer() {
  return (
    <footer className="footer">
      <p>
        Built with <a href="https://nextjs.org">Next.js</a>, deployed on{" "}
        <a href="https://vercel.com">Vercel</a>.
      </p>
      <p>
        Last updated <time dateTime={lastUpdated.iso}>{lastUpdated.label}</time>
        {" · "}
        <a href={site.source}>Source on GitHub</a>
      </p>
    </footer>
  );
}
