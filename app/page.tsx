import Link from "next/link";
import { Flock } from "@/components/Flock";
import { Marked } from "@/components/Marked";
import { RagBoard } from "@/components/RagBoard";
import { SiteFooter } from "@/components/SiteFooter";
import { about, education, experience, otherProjects, project, site } from "@/content/site";

export const metadata = { alternates: { canonical: "/" } };

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  jobTitle: site.role,
  url: site.url,
  email: `mailto:${site.email}`,
  sameAs: [site.socials.github, site.socials.linkedin],
};

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="section" aria-labelledby={`${id}-label`}>
      <h2 id={`${id}-label`} className="label">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }}
      />

      <a href="#content" className="skip-link">
        Skip to content
      </a>

      <Flock />

      <div className="home">
        <header className="sidebar">
          <div>
            <h1 className="sidebar__name">{site.name}</h1>
            <p className="sidebar__role mono">{site.role}</p>
            <p className="sidebar__tagline">{site.tagline}</p>
            <nav aria-label="Sections">
              <ul className="sidebar__nav">
                {site.nav.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`}>{item.label}</a>
                  </li>
                ))}
              </ul>
            </nav>

            <details className="flock-note">
              <summary>Curious about the cursor?</summary>
              <p>
                Twelve dots follow your mouse, form a ring, then all cross
                through the same centre at once, the classic case where moving
                agents jam. Each dot books a departure time whose path stays
                clear of the others, the same space-time planning behind{" "}
                <Link href="/work/fly-in">Fly-In</Link>. Rest the mouse and they
                keep reshaping, never touching.
              </p>
            </details>
          </div>

          <ul className="sidebar__socials">
            <li>
              <a href={site.socials.github} rel="me">
                GitHub
              </a>
            </li>
            <li>
              <a href={site.socials.linkedin} rel="me">
                LinkedIn
              </a>
            </li>
            <li>
              <a href={`mailto:${site.email}`}>Email</a>
            </li>
          </ul>
        </header>

        <main id="content" className="content">
          <Section id="about" title="About">
            {about.map((paragraph, i) => (
              <p key={paragraph}>
                <Marked text={paragraph} />
                {i === about.length - 1 && (
                  <>
                    {" "}
                    <a href={`mailto:${site.email}`}>Write to me</a>.
                  </>
                )}
              </p>
            ))}
          </Section>

          <Section id="experience" title="Experience">
            {experience.map((job) => (
              <article key={job.company}>
                <div className="job__head">
                  <h3 className="job__company">{job.company}</h3>
                  <span className="job__period mono">{job.period}</span>
                </div>
                <p className="job__title">{job.title}</p>
                <p className="job__summary">
                  <Marked text={job.summary} />
                </p>
                <p className="job__scope">
                  <Marked text={job.scope} />
                </p>
                <ol className="job__steps">
                  {job.steps.map((step) => (
                    <li key={step.name}>
                      <h4>{step.name}</h4>
                      <p>
                        <Marked text={step.detail} />
                      </p>
                    </li>
                  ))}
                </ol>
                <p className="stack mono">{job.stack.join(", ")}</p>
              </article>
            ))}
          </Section>

          <Section id="work" title="Selected work">
            <h3 className="project__name">{project.name}</h3>
            <p className="project__text">
              <Marked text={project.text} />
            </p>
            <p className="stack mono">{project.stack.join(", ")}</p>
            <RagBoard />
          </Section>

          <Section id="other" title="Other projects">
            <ul className="other-list">
              {otherProjects.map((project) => (
                <li key={project.name}>
                  <strong>
                    <a href={project.repo} className="term">
                      {project.name}
                    </a>
                  </strong>
                  : {project.blurb}
                </li>
              ))}
            </ul>
            <p className="other__more">
              <a href={`${site.socials.github}?tab=repositories`}>
                Smaller builds (libft, push_swap, pygrep, and others) on GitHub →
              </a>
            </p>
          </Section>

          <section
            id="education"
            className="section education"
            aria-labelledby="education-label"
          >
            <h2 id="education-label" className="label">
              04 — Education
            </h2>
            {education.map((entry) => (
              <div key={entry.school} className="edu-row">
                <span className="edu-row__school">{entry.school}</span>
                <span className="edu-row__period mono">{entry.period}</span>
              </div>
            ))}
          </section>

          <SiteFooter />
        </main>
      </div>
    </>
  );
}
