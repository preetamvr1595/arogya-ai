export type Cmd = { kind: "select"; index: number } | { kind: "book" } | { kind: "navigate" } | { kind: "yes" } | { kind: "no" } | null;

const ORD: [RegExp, number][] = [
  [/\b(first|1st|one|1)\b|ondu|ಒಂದು|एक|पहला|pehla/, 0], [/\b(second|2nd|two|2)\b|eradu|ಎರಡು|दो|दूसरा|doosra/, 1],
  [/\b(third|3rd|three|3)\b|mooru|ಮೂರು|तीन|तीसरा|teesra/, 2], [/\b(fourth|4th|four|4)\b|naalku|ನಾಲ್ಕು|चार/, 3],
];
export function parseCommand(text: string): Cmd {
  const t = text.toLowerCase();
  if (/navigate|directions?|route|take me|guide me|raasta|rasta|daari|ದಾರಿ|नेविगेट|रास्ता/.test(t)) return { kind: "navigate" };
  if (/\bbook\b|request|confirm|appointment|send|बुक|ಬುಕ್/.test(t)) return { kind: "book" };
  for (const [re, i] of ORD) if (re.test(t) && t.split(/\s+/).length <= 6) return { kind: "select", index: i };
  if (/\b(no|nope|don'?t|cancel)\b|nahi|नहीं|illa|ಇಲ್ಲ|ಬೇಡ/.test(t)) return { kind: "no" };
  if (/\b(yes|yeah|yep|sure|ok|okay|allow)\b|haan|हाँ|हां|houdu|ಹೌದು|sari|ಸರಿ/.test(t)) return { kind: "yes" };
  return null;
}
