import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="not-found">
      <p className="label">404</p>
      <h1>Nothing at this address.</h1>
      <p>
        The link may be old, or mistyped. <Link href="/">Everything is on the homepage</Link>.
      </p>
    </main>
  );
}
