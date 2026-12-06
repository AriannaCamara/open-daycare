import { ImageResponse } from "next/og";
import { BRAND_NAME, DAYCARE_NAME, PawIcon } from "@/app/_components/brand";
import { daycareShortName } from "@/app/_data/daycare";

// OG image de la app (SPEC 34): se genera en build, sin fetch de fuentes
// externas (next/og trae su Geist por defecto).
export const alt = `${BRAND_NAME} · ${DAYCARE_NAME}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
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
          background: "linear-gradient(155deg, #F6A98E 0%, #F2937A 45%, #EC7E62 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 76,
              height: 76,
              borderRadius: 22,
              background: "rgba(255, 255, 255, 0.22)",
            }}
          >
            <PawIcon size={40} />
          </div>
          <span style={{ fontSize: 34, fontWeight: 600, letterSpacing: 0.5 }}>
            {BRAND_NAME}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <span style={{ fontSize: 64, fontWeight: 600, lineHeight: 1.12 }}>
            El día de cada niño,
            <br />
            compartido con su familia.
          </span>
          <span style={{ fontSize: 26, color: "rgba(255, 255, 255, 0.92)" }}>
            Guardería · {daycareShortName(DAYCARE_NAME)}
          </span>
        </div>
      </div>
    ),
    { ...size },
  );
}
