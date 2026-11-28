import { ImageResponse } from "next/og";
import { OgAvatar } from "@/lib/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex" }}>
      <OgAvatar id="santa" size={64} shadow={false} />
    </div>,
    size,
  );
}
