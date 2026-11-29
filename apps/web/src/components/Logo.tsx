export default function Logo({ size = 120, color = "#fff" }: { size?: number; color?: string }) {
  // Heart outline with a heartbeat line - original mark for ArogyaAI.
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M60 104C28 80 14 62 14 42c0-14 10-24 23-24 10 0 18 5 23 13 5-8 13-13 23-13 13 0 23 10 23 24 0 20-14 38-46 62z" />
      <path className="ecg" d="M8 62h30l8-18 14 36 10-24 6 6h36" />
    </svg>
  );
}
