export type Contact = { name: string; phone: string };
const get = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
export const prefs = {
  contact: (): Contact | null => get<Contact | null>("arogya_contact", null),
  setContact: (c: Contact | null) => { if (c) localStorage.setItem("arogya_contact", JSON.stringify(c)); else localStorage.removeItem("arogya_contact"); },
  easy: (): boolean => get<boolean>("arogya_easy", false),
  setEasy: (v: boolean) => { localStorage.setItem("arogya_easy", JSON.stringify(v)); document.documentElement.classList.toggle("easy", v); },
};
export function applyPrefs() { document.documentElement.classList.toggle("easy", prefs.easy()); }

/** Builds a help message with a map link. The user still taps Send - nothing is sent automatically. */
export function helpMessage(lat?: number, lng?: number, reasons: string[] = []): string {
  const where = lat != null && lng != null ? ` My location: https://maps.google.com/?q=${lat},${lng}` : "";
  const why = reasons.length ? ` (${reasons.join(", ")})` : "";
  return `I need urgent help${why}. I am using Arogya Connect to contact emergency services.${where}`;
}
