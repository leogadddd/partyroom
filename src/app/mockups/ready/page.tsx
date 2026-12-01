"use client";

import { SaveHostLinkSheet } from "@/components/SaveHostLink";

/** The "room is ready" screen with a fake host token (links go nowhere). */
export default function ReadyDemo() {
  return <SaveHostLinkSheet hostToken="mock-host-token-for-preview" onOpen={() => {}} />;
}
