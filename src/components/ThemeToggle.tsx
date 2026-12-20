"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const THEME_KEY = "navalho_theme";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem(THEME_KEY);
      const initial = saved === "light" ? "light" : "dark";
      setTheme(initial);
      applyTheme(initial);
    } catch {
      // ignore
    }
  }, []);

  function applyTheme(next: "dark" | "light") {
    const root = document.documentElement;
    if (next === "light") {
      root.setAttribute("data-theme", "light");
      root.style.colorScheme = "light";
    } else {
      root.removeAttribute("data-theme");
      root.style.colorScheme = "dark";
    }
  }

  function toggle() {
    const next: "dark" | "light" = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
      title={theme === "dark" ? "Modo claro" : "Modo escuro"}
      className={`theme-toggle-btn inline-flex items-center justify-center w-9 h-9 rounded-xl border border-zinc-800 bg-zinc-900/90 text-zinc-300 hover:border-orange-500/60 hover:text-orange-400 transition cursor-pointer shrink-0 ${className}`}
    >
      {mounted && theme === "light" ? (
        <Moon className="w-4 h-4" />
      ) : (
        <Sun className="w-4 h-4" />
      )}
    </button>
  );
}
