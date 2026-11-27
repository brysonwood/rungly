let counter = 0;

export function uid(prefix = "id"): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter.toString(36)}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function formatMs(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(ms % 1000 === 0 ? 0 : 1)} s`;
}

export function isNumericString(value: string): boolean {
  return value.trim() !== "" && Number.isFinite(Number(value));
}

export function titleCase(value: string): string {
  return value.replace(/(^|\s|-)\w/g, (m) => m.toUpperCase());
}
