import { ImageResponse } from "next/og";
import { googleFont, OG, OgAvatar } from "@/lib/og";
import { siteUrl } from "@/lib/site";

export const alt = "Partyroom: party games on everyone's phone. No app, no sign-up.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TITLE_A = "What's the";
const TITLE_B = "party";
const TITLE_C = "tonight?";
const BODY = "Secret Santa & party games on everyone's phone.";
const STICKER = "no app · no sign-up · free";

/** Link preview card for social platforms and chat apps. */
export default async function Image() {
  const host = siteUrl().host;
  const showHost = !/localhost|127\.0\.0\.1/.test(host);
  const display = `partyroom.${TITLE_A}${TITLE_B}${TITLE_C}${BODY}`;
  const [fredoka, fredokaSemi, gochi] = await Promise.all([
    googleFont("Fredoka", 700, display),
    googleFont("Fredoka", 600, `${BODY}${host}`),
    googleFont("Gochi Hand", 400, STICKER),
  ]);
  const fonts = [
    fredoka && { name: "Fredoka", data: fredoka, weight: 700 as const },
    fredokaSemi && { name: "Fredoka", data: fredokaSemi, weight: 600 as const },
    gochi && { name: "Gochi", data: gochi, weight: 400 as const },
  ].filter(Boolean) as { name: string; data: ArrayBuffer; weight: 400 | 600 | 700 }[];

  const crew: [string, number, number, number, number][] = [
    // id, size, left, top, rotate
    ["santa", 190, 770, 60, -8],
    ["fox", 150, 990, 110, 9],
    ["panda", 128, 800, 320, 7],
    ["reindeer", 158, 948, 292, -6],
    ["bunny", 104, 1080, 340, 10],
    ["penguin", 110, 845, 478, -10],
    ["frog", 104, 1000, 486, 6],
  ];

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: OG.cream,
        backgroundImage: "radial-gradient(rgba(35,27,22,0.07) 2px, transparent 2px)",
        backgroundSize: "28px 28px",
        fontFamily: "Fredoka",
        color: OG.ink,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", padding: "64px 0 0 72px", width: 700 }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>
          partyroom<span style={{ color: OG.orange }}>.</span>
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 54,
            alignSelf: "flex-start",
            fontFamily: "Gochi",
            fontSize: 30,
            background: "#fff",
            border: `4px solid ${OG.ink}`,
            borderRadius: 12,
            padding: "2px 16px",
            boxShadow: `4px 4px 0 ${OG.ink}`,
            transform: "rotate(-3deg)",
          }}
        >
          {STICKER}
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 22, fontSize: 90, fontWeight: 700, lineHeight: 1, letterSpacing: -2 }}>
          <div style={{ display: "flex" }}>
            {TITLE_A}&nbsp;<span style={{ color: OG.orange }}>{TITLE_B}</span>
          </div>
          <div style={{ display: "flex" }}>{TITLE_C}</div>
        </div>
        <div style={{ display: "flex", marginTop: 26, fontSize: 34, fontWeight: 600, color: OG.soft, lineHeight: 1.25 }}>{BODY}</div>
      </div>

      {crew.map(([id, s, left, top, rotate]) => (
        <div key={id} style={{ position: "absolute", left, top, display: "flex" }}>
          <OgAvatar id={id} size={s} rotate={rotate} />
        </div>
      ))}

      {showHost && (
        <div
          style={{
            position: "absolute",
            left: 72,
            bottom: 52,
            display: "flex",
            fontSize: 28,
            fontWeight: 600,
            background: OG.orange,
            color: "#fff",
            border: `4px solid ${OG.ink}`,
            borderRadius: 18,
            padding: "8px 22px",
            boxShadow: `5px 5px 0 ${OG.ink}`,
          }}
        >
          {host}
        </div>
      )}
    </div>,
    { ...size, fonts },
  );
}
