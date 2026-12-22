export const DEFAULT_ACCENT_COLOR = "#F97316";

export const ACCENT_COLOR_PRESETS = [
  { name: "Laranja", hex: "#F97316", badge: "Padrão" },
  { name: "Verde", hex: "#10B981" },
  { name: "Azul", hex: "#3B82F6" },
  { name: "Lilás", hex: "#A855F7" },
  { name: "Vermelho", hex: "#EF4444" },
  { name: "Dourado", hex: "#EAB308" },
] as const;

const ACCENT_CSS_VARS = [
  "--color-orange-500",
  "--color-orange-400",
  "--color-orange-300",
  "--color-orange-200",
  "--color-orange-100",
  "--color-orange-950",
] as const;

function parseHex(hex: string): [number, number, number] | null {
  const clean = hex.trim();
  if (!/^#[0-9A-Fa-f]{6}$/.test(clean)) return null;
  const n = parseInt(clean.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  weightB: number
): string {
  const wA = 1 - weightB;
  const r = Math.round(a[0] * wA + b[0] * weightB);
  const g = Math.round(a[1] * wA + b[1] * weightB);
  const bl = Math.round(a[2] * wA + b[2] * weightB);
  return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export function applyTenantAccentColor(hex: string | undefined | null): void {
  if (typeof document === "undefined") return;
  const normalized = (hex ?? "").trim().toUpperCase();
  if (!normalized || normalized === DEFAULT_ACCENT_COLOR) {
    resetTenantAccentColor();
    return;
  }

  const rgb = parseHex(normalized);
  if (!rgb) {
    resetTenantAccentColor();
    return;
  }

  const root = document.documentElement;
  const isLight = root.getAttribute("data-theme") === "light";
  const white: [number, number, number] = [255, 255, 255];
  const dark: [number, number, number] = [15, 15, 20];

  if (isLight) {
    root.style.setProperty("--color-orange-500", mixRgb(rgb, dark, 0.12));
    root.style.setProperty("--color-orange-400", mixRgb(rgb, dark, 0.24));
    root.style.setProperty("--color-orange-300", mixRgb(rgb, dark, 0.28));
    root.style.setProperty("--color-orange-200", mixRgb(rgb, dark, 0.36));
    root.style.setProperty("--color-orange-100", mixRgb(rgb, dark, 0.45));
    root.style.setProperty("--color-orange-950", mixRgb(rgb, white, 0.78));
  } else {
    root.style.setProperty("--color-orange-500", normalized);
    root.style.setProperty("--color-orange-400", mixRgb(rgb, white, 0.18));
    root.style.setProperty("--color-orange-300", mixRgb(rgb, white, 0.36));
    root.style.setProperty("--color-orange-200", mixRgb(rgb, white, 0.55));
    root.style.setProperty("--color-orange-100", mixRgb(rgb, white, 0.75));
    root.style.setProperty("--color-orange-950", mixRgb(rgb, dark, 0.72));
  }
}

export function resetTenantAccentColor(): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  for (const v of ACCENT_CSS_VARS) {
    root.style.removeProperty(v);
  }
}
