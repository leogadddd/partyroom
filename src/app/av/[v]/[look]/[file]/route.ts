import { AVATARS } from "@/components/avatar-art";
import { LOOK_IDS, type LookId } from "@/components/avatar-looks";
import { AVATAR_ART_VERSION, AVATAR_VARIANTS, avatarSvg, type AvatarVariant } from "@/lib/avatar-svg";

/** Every avatar × look × face, prerendered at build time as plain SVG files. */
export function generateStaticParams() {
  return LOOK_IDS.flatMap((look) => Object.keys(AVATARS).flatMap((id) => AVATAR_VARIANTS.map((variant) => ({ v: `v${AVATAR_ART_VERSION}`, look, file: `${id}-${variant}.svg` }))));
}

export async function GET(_req: Request, ctx: RouteContext<"/av/[v]/[look]/[file]">) {
  const { look, file } = await ctx.params;
  const m = /^([a-z]+)-(open|blink|happy)\.svg$/.exec(file);
  if (!m || !AVATARS[m[1]] || !(LOOK_IDS as string[]).includes(look)) return new Response("Not found", { status: 404 });
  return new Response(avatarSvg(m[1], look as LookId, m[2] as AvatarVariant), {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      // The version in the path changes whenever the art does.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
