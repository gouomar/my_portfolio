/**
 * Plain text with two marks: **a number** gets a light highlight, and
 * [a term](url) links to where it is defined.
 */
export function Marked({ text }: { text: string }) {
  return text.split(/(\*\*.+?\*\*|\[.+?\]\(.+?\))/).map((part, i) => {
    if (part.startsWith("**")) return <mark key={i}>{part.slice(2, -2)}</mark>;
    const link = /^\[(.+)\]\((.+)\)$/.exec(part);
    if (!link) return part;
    return (
      <a key={i} href={link[2]} className="term">
        {link[1]}
      </a>
    );
  });
}
