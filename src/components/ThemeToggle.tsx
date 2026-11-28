"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { THEME_KEY as KEY } from "@/lib/theme";

type Theme = "light" | "dark";

const readTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
function subscribe(onChange: () => void) {
  const obs = new MutationObserver(onChange);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => obs.disconnect();
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const t = useTranslations("common");
  const theme = useSyncExternalStore(subscribe, readTheme, () => null);

  function flip() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(KEY, next);
    } catch {}
    const apply = () => {
      document.documentElement.dataset.theme = next;
    };
    // Cross-fade the whole page where the browser supports it.
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
    if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
    const root = document.documentElement;
    root.classList.add("pr-theme-switch");
    doc.startViewTransition(apply).finished.finally(() => root.classList.remove("pr-theme-switch"));
  }

  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={flip}
      className={`icon-btn overflow-hidden ${className}`}
      aria-label={dark ? t("lightMode") : t("darkMode")}
      title={dark ? t("lightMode") : t("darkMode")}
    >
      <AnimatePresence mode="wait" initial={false}>
        {theme && (
          <motion.span
            key={theme}
            initial={{ y: 18, rotate: -90, opacity: 0 }}
            animate={{ y: 0, rotate: 0, opacity: 1 }}
            exit={{ y: -18, rotate: 90, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 20 }}
            className="flex"
          >
            {dark ? <Moon className="size-5" strokeWidth={2.5} /> : <Sun className="size-5" strokeWidth={2.5} />}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
