import { notFound } from "next/navigation";
import { isToolId, TOOL_IDS } from "@/lib/tools";
import { SoloTool } from "./SoloTool";

/** /play/coin, /play/dice, /play/picker, /play/wheel: prerendered, no room needed. */
export function generateStaticParams() {
  return TOOL_IDS.map((game) => ({ game }));
}

export default async function SoloToolPage({ params }: PageProps<"/play/[game]">) {
  const { game } = await params;
  if (!isToolId(game)) notFound();
  return <SoloTool game={game} />;
}
