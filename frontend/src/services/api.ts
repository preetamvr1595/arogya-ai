export type Provider = {
  id: number; kind: string; name: string; specialty: string; qualifications: string; address: string;
  lat: number; lng: number; phone: string; languages: string; home_visit: boolean; service_radius_km: number;
  available: boolean; status: string; is_demo: boolean; verified: boolean; registration_number: string;
  distance_km?: number; eta_min?: number;
};
export type Action = { type: string; data: Record<string, any> };
export type Turn = {
  session_id: string; assistant_text: string; language: string; urgency: string; state: Record<string, any>;
  action: Action; guidance: { title: string; steps: string[]; see_doctor_if: string[]; avoid: string[]; reviewed: string }[];
  engine: string; safety_reasons: string[]; user_translation?: string; audio_base64?: string;
};
export type RouteInfo = { source: string; distance_km: number; duration_min: number; geometry: [number, number][]; steps: { text: string; distance_m: number }[] };
export type DoctorRequest = {
  id: number; status: string; type: string; patient_name: string; patient_phone: string; summary: string;
  patient_lat: number | null; patient_lng: number | null; patient_address: string; location_hidden_until_accept: boolean; created_at: string;
};
export type VisionResult = {
  observations: string[];
  image_quality: string;
  uncertainties: string[];
  follow_up: string[];
  assistant_text: string;
  language: string;
};

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

async function req<T>(path: string, opts: RequestInit & { token?: string; patientToken?: string } = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(opts.headers as any) };
  if (opts.token) headers["Authorization"] = `Bearer ${opts.token}`;
  if (opts.patientToken) headers["X-Patient-Token"] = opts.patientToken;
  const r = await fetch(`${API_BASE}/api${path}`, { ...opts, headers });
  if (!r.ok) {
    let msg = r.statusText;
    try { const j = await r.json(); msg = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail); } catch { /* ignore */ }
    throw new Error(msg);
  }
  return r.json();
}
const post = (b: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(b) });

export const api = {
  config: () => req<{ gemini: boolean; sarvam: boolean; demo_mode: boolean; notes: { voice: string; llm: string } }>("/config"),
  turn: (session_id: string, text: string, language_hint?: string, lat?: number, lng?: number, location_name?: string) =>
    req<Turn>("/turn", post({ session_id, text, language_hint, lat, lng, location_name })),
  reset: (sid: string) => req(`/sessions/${sid}/reset`, { method: "POST" }),
  search: (lat: number, lng: number, mode: "home" | "clinic") => req<{ providers: Provider[] }>(`/providers/search?lat=${lat}&lng=${lng}&mode=${mode}`),
  searchHospitals: (lat: number, lng: number, location_name = "", query = "") =>
    req<{ query: string; answer?: string; results: Array<{ title: string; url: string; content: string; score: number }>; source: string }>("/hospitals/search", post({ lat, lng, location_name, query })),
  route: (a: [number, number], b: [number, number]) => req<RouteInfo>(`/route?from_lat=${a[0]}&from_lng=${a[1]}&to_lat=${b[0]}&to_lng=${b[1]}`),
  book: (b: Record<string, unknown>) => req<{ id: number; status: string; token: string }>("/bookings", post(b)),
  bookingStatus: (id: number, token: string) => req<any>(`/bookings/${id}`, { patientToken: token }),
  cancelBooking: (id: number, token: string) => req<any>(`/bookings/${id}/cancel`, { method: "POST", patientToken: token }),
  emergencyEvent: (session_id: string, consent: boolean, trigger: string) => req("/emergency/event", post({ session_id, consent, trigger })),
  stt: async (blob: Blob, lang?: string) => {
    const fd = new FormData(); fd.append("file", blob, "audio.webm");
    if (lang && lang !== "auto") fd.append("language_code", lang);
    const r = await fetch(`${API_BASE}/api/stt`, { method: "POST", body: fd });
    if (!r.ok) throw new Error("stt failed");
    return r.json() as Promise<{ text: string; language: string }>;
  },
  tts: (text: string, language: string) => req<{ audio_base64: string }>("/tts", post({ text, language })),
  analyzeVision: (session_id: string, image_base64: string, context = "", language = "en-IN") =>
    req<VisionResult>("/vision/analyze", post({ session_id, image_base64, context, language })),
  register: (b: Record<string, unknown>) => req<{ id: number; message: string }>("/providers/register", post(b)),
  doctorLogin: (registration_number: string, phone: string) => req<{ token: string; provider: Provider }>("/auth/doctor", post({ registration_number, phone })),
  doctorRequests: (token: string) => req<{ provider: Provider; requests: DoctorRequest[] }>("/doctor/requests", { token }),
  doctorDecision: (token: string, id: number, accept: boolean) => req(`/doctor/bookings/${id}/decision`, { ...post({ accept }), token }),
  doctorStatus: (token: string, id: number, status: string) => req(`/doctor/bookings/${id}/status`, { ...post({ status }), token }),
  doctorAvailability: (token: string, available: boolean) => req("/doctor/availability", { ...post({ available }), token }),
  adminLogin: (pin: string) => req<{ token: string }>("/auth/admin", post({ pin })),
  adminProviders: (token: string) => req<Provider[]>("/admin/providers", { token }),
  adminDecide: (token: string, id: number, approve: boolean) => req(`/admin/providers/${id}/decision`, { ...post({ approve }), token }),
  adminInsights: (token: string) => req<{ top_symptoms: { name: string; count: number }[]; demo_top_symptoms: { name: string; count: number }[]; urgency: Record<string, number>; languages: Record<string, number>; demo_rows: number; note: string }>("/admin/insights", { token }),
  adminDemoInsights: (token: string, on: boolean) => req("/admin/insights/demo-data", { method: on ? "POST" : "DELETE", token }),
  adminOverview: (token: string) => req<Record<string, number>>("/admin/overview", { token }),
};
