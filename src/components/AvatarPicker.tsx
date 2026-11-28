"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar, AVATAR_IDS } from "@/components/avatars";

export function AvatarPicker({ value, onChange, size = 76 }: { value: string | null; onChange: (id: string) => void; size?: number }) {
  const t = useTranslations("avatars");
  return (
    <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6" role="radiogroup">
      {AVATAR_IDS.map((id) => (
        <button
          key={id}
          type="button"
          role="radio"
          onClick={() => onChange(id)}
          aria-label={t(id)}
          aria-checked={value === id}
          className={`relative rounded-[18px] transition-transform active:scale-95 ${value === id ? "-translate-y-1" : ""}`}
        >
          <Avatar id={id} size={size} className={`aspect-square !h-auto !w-full ${value === id ? "shadow-pop" : ""}`} />
          {value === id && (
            <span className="absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full border-2 border-ink bg-orange text-white">
              <Check className="size-3.5" strokeWidth={4} />
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
