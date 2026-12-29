import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/content/site";

/** The link preview, drawn once at build time in the site's own type. */
export const alt = `${site.name} — ${site.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Committed as TTF, because the renderer can't read woff2.
const font = (file: string) => fs.readFileSync(path.join(process.cwd(), "assets", "fonts", file));

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#F6F3EC",
          color: "#1B1A17",
          fontFamily: "Work Sans",
        }}
      >
        <div
          style={{
            fontFamily: "Plex Mono",
            fontSize: 22,
            letterSpacing: "0.08em",
            color: "#5F5B51",
            textTransform: "uppercase",
          }}
        >
          {site.role}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ fontFamily: "Fraunces", fontSize: 88, letterSpacing: "-0.01em" }}>{site.name}</div>
          <div style={{ fontSize: 34, lineHeight: 1.4, color: "#4A463D", maxWidth: 1040 }}>{site.tagline}</div>
        </div>
        <div style={{ height: 2, width: 120, background: "#35506B" }} />
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Fraunces", data: font("fraunces-600.ttf"), weight: 600 },
        { name: "Plex Mono", data: font("plex-mono-400.ttf"), weight: 400 },
        { name: "Work Sans", data: font("work-sans-400.ttf"), weight: 400 },
      ],
    },
  );
}
