import { useEffect, useState } from "react";

export type Theme = "light" | "dark";
const KEY = "theme";
const LEGACY = "cp_tema"; // valores antigos: "claro" | "escuro"

export function readStoredTheme(): Theme {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "dark" || v === "light") return v;
    const legacy = localStorage.getItem(LEGACY);
    if (legacy === "escuro") return "dark";
    if (legacy === "claro") return "light";
  } catch { /* ignore */ }
  return "light";
}

export function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.dataset.theme = theme;
}

export function setStoredTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
    localStorage.setItem(LEGACY, theme === "dark" ? "escuro" : "claro");
  } catch { /* ignore */ }
  applyTheme(theme);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
  }
}

/**
 * Hook central de tema. Sincroniza com localStorage + classe `dark` no <html>
 * e reage a mudanças feitas em outras partes do app (ou outras abas).
 */
export function useTheme(): [Theme, (t: Theme) => void, () => void] {
  const [theme, setTheme] = useState<Theme>(() =>
    typeof window === "undefined" ? "light" : readStoredTheme(),
  );

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const onCustom = (e: Event) => {
      const next = (e as CustomEvent<Theme>).detail;
      if (next === "dark" || next === "light") setTheme(next);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && (e.newValue === "dark" || e.newValue === "light")) {
        setTheme(e.newValue);
      }
    };
    window.addEventListener("themechange", onCustom as EventListener);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("themechange", onCustom as EventListener);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const set = (t: Theme) => setStoredTheme(t);
  const toggle = () => setStoredTheme(theme === "dark" ? "light" : "dark");
  return [theme, set, toggle];
}

/** Snippet inlined no <head> para aplicar tema antes da primeira pintura (sem flash). */
export const THEME_INIT_SCRIPT = `(function(){try{var k=localStorage.getItem('theme');if(k!=='dark'&&k!=='light'){var l=localStorage.getItem('cp_tema');k=l==='escuro'?'dark':(l==='claro'?'light':'light');}if(k==='dark'){document.documentElement.classList.add('dark');}document.documentElement.dataset.theme=k;}catch(e){}})();`;
