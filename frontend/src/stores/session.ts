import { create } from "zustand";
import type { Action, Provider, Turn } from "../services/api";

export type BookingCardData = {
  id: number;
  token: string;
  providerName: string;
  specialty: string;
  address: string;
  mode: "home" | "clinic";
  time: string;
  status: string;
};

export type Msg = {
  id: number;
  role: "user" | "assistant";
  text: string;
  lang?: string;
  image?: string;
  action?: Action;
  translation?: string;
  bookingInfo?: BookingCardData;
};
export type Phase = "idle" | "listening" | "thinking" | "speaking";
export type Loc = { lat: number; lng: number; area_name?: string; city?: string; demo?: boolean };

type S = {
  sessionId: string;
  messages: Msg[];
  phase: Phase;
  urgency: string;
  state: Record<string, any>;
  guidance: Turn["guidance"];
  language: string;
  emergency: { reasons: string[]; declined?: boolean } | null;
  pendingLocation: "home" | "clinic" | null;
  location: Loc | null;
  providers: Provider[];
  careMode: "home" | "clinic" | null;
  selected: Provider | null;
  booking: { id: number; token: string } | null;
  engine: string;
  add: (m: Omit<Msg, "id">) => void;
  setPhase: (p: Phase) => void;
  applyTurn: (t: Turn) => Action;
  set: (p: Partial<S>) => void;
  resetAll: () => void;
};

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
let n = 0;

export const useSession = create<S>((set, get) => ({
  sessionId: newId(),
  messages: [], phase: "idle", urgency: "undetermined", state: {}, guidance: [], language: "en-IN",
  emergency: null, pendingLocation: null, location: null, providers: [], careMode: null, selected: null, booking: null, engine: "demo",
  add: (m) => set((s) => ({ messages: [...s.messages, { ...m, id: ++n }] })),
  setPhase: (phase) => set({ phase }),
  applyTurn: (t) => {
    if (t.user_translation) {
      const msgs = [...get().messages];
      for (let i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i].role === "user") {
          msgs[i] = { ...msgs[i], translation: t.user_translation };
          break;
        }
      }
      set({ messages: msgs });
    }
    get().add({ role: "assistant", text: t.assistant_text, lang: t.language, action: t.action });
    set({
      urgency: t.urgency, state: t.state, language: t.language, engine: t.engine,
      guidance: t.guidance.length ? t.guidance : get().guidance,
      emergency: t.action.type === "emergency_prompt" ? { reasons: t.safety_reasons, declined: !!t.action.data.declined }
        : t.action.type === "emergency_handoff" ? { reasons: get().emergency?.reasons ?? [] } : get().emergency,
      pendingLocation: t.action.type === "request_location" ? (t.action.data.then as "home" | "clinic") : get().pendingLocation,
    });
    return t.action;
  },
  set: (p) => set(p),
  resetAll: () => set({ sessionId: newId(), messages: [], phase: "idle", urgency: "undetermined", state: {}, guidance: [], emergency: null,
    pendingLocation: null, providers: [], careMode: null, selected: null, booking: null }),
}));
