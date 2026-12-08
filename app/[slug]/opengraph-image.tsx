import { ImageResponse } from "next/og";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";

// Preview-kaart (Open Graph) voor een gedenkplek: de blauwe lucht met een paar
// sterretjes, de foto in een witte cirkel en de naam. Dit wordt automatisch de
// og:image, dus delen via WhatsApp/e-mail/Facebook toont de plek zelf i.p.v.
// het Benji-logo.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "Troostplek";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Een paar vaste sterretjes in de bovenlucht (buiten de fotocirkel).
const STERREN = [
  { x: 120, y: 90, s: 16 },
  { x: 250, y: 160, s: 11 },
  { x: 420, y: 70, s: 13 },
  { x: 560, y: 130, s: 9 },
  { x: 720, y: 90, s: 14 },
  { x: 870, y: 150, s: 11 },
  { x: 1000, y: 85, s: 16 },
  { x: 1080, y: 200, s: 10 },
  { x: 190, y: 250, s: 10 },
  { x: 980, y: 280, s: 12 },
];

export default async function Image({
  params,
}: {
  params: { slug: string };
}) {
  const plek = await fetchQuery(api.gedenkplekken.getBySlug, {
    slug: params.slug,
  }).catch(() => null);

  // Nog niet online (deel-slot): geen naam/foto tonen in de preview.
  const data = plek && plek.online !== false ? plek : null;
  const naam = data?.naam ?? "Troostplek";
  const foto = data?.fotoUrl ?? null;
  const datums = [data?.vanaf, data?.tot].filter(Boolean).join("   ·   ");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          background:
            "linear-gradient(180deg, #32507d 0%, #4a6b99 28%, #86a7cd 58%, #c4d6e8 80%, #e9eef1 92%, #faf7f2 100%)",
        }}
      >
        {STERREN.map((s, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: s.x,
              top: s.y,
              width: s.s,
              height: s.s,
              background: "#fffdf4",
              transform: "rotate(45deg)",
              borderRadius: 3,
              display: "flex",
            }}
          />
        ))}

        <div
          style={{
            display: "flex",
            width: 280,
            height: 280,
            borderRadius: 280,
            border: "12px solid #ffffff",
            overflow: "hidden",
            background: "#e7e2da",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 16px 50px rgba(20,30,50,0.3)",
          }}
        >
          {foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={foto}
              width={280}
              height={280}
              alt=""
              style={{
                width: 280,
                height: 280,
                objectFit: "cover",
                objectPosition: "50% 32%",
              }}
            />
          ) : (
            <div style={{ display: "flex", fontSize: 140, color: "#b7b0a5" }}>
              {naam.charAt(0)}
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            marginTop: 40,
            fontSize: 66,
            color: "#2b2b2b",
          }}
        >
          {naam}
        </div>

        {datums ? (
          <div
            style={{
              display: "flex",
              marginTop: 12,
              fontSize: 28,
              letterSpacing: 8,
              color: "#5b6672",
            }}
          >
            {datums}
          </div>
        ) : null}
      </div>
    ),
    { ...size }
  );
}
