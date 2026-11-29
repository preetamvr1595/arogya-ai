// Conservative, widely published first-aid basics shown WHILE the user connects to 112.
// PROTOTYPE CONTENT: needs clinician / Red Cross-style review before real use.
export type Aid = { key: string; title: string; steps: string[] };

export const FIRST_AID: Aid[] = [
  { key: "severe bleeding", title: "Bleeding", steps: ["Press firmly on the wound with a clean cloth. Do not remove it if soaked - add more on top.", "Keep pressing until help arrives.", "If a limb, raise it if that doesn't cause pain."] },
  { key: "chest pain", title: "Chest pain", steps: ["Stop what you are doing and sit down, leaning back comfortably.", "Loosen tight clothing. Stay calm and still.", "Do not drive yourself. Keep your phone beside you."] },
  { key: "difficulty breathing", title: "Trouble breathing", steps: ["Sit upright - do not lie flat.", "Open windows or move to fresh air. Loosen tight clothing.", "Use your own prescribed inhaler only if you have one."] },
  { key: "loss of consciousness", title: "Person is unconscious", steps: ["Check if they respond and are breathing.", "If breathing, lay them on their side. If not breathing, tell the 112 operator - they will guide you through CPR.", "Do not give food or water."] },
  { key: "accident or serious injury", title: "Accident or injury", steps: ["Move away from traffic or danger only if it is unsafe where you are.", "Do not move someone with a possible neck or back injury unless in immediate danger.", "Control bleeding with firm pressure. Keep the person warm."] },
  { key: "seizure", title: "Seizure", steps: ["Clear space around the person and cushion their head.", "Do not hold them down or put anything in their mouth.", "Note the time. Turn them on their side when the shaking stops."] },
  { key: "stroke signs", title: "Possible stroke", steps: ["Note the time the symptoms started - tell the operator.", "Keep them seated or lying comfortably. Give no food, drink or medicine."] },
  { key: "poisoning or overdose", title: "Poisoning", steps: ["Keep the container or substance to show the responders.", "Do not make the person vomit unless the 112 operator says to."] },
];
export const GENERIC_AID: Aid = { key: "generic", title: "While you wait", steps: ["Stay on the line with 112 and follow the operator.", "Tell them your location and what happened.", "Unlock your door or ask someone to wait outside for responders."] };

export function aidFor(reasons: string[]): Aid[] {
  const hit = FIRST_AID.filter((a) => reasons.some((r) => r.toLowerCase().includes(a.key)));
  return hit.length ? hit.slice(0, 3) : [GENERIC_AID];
}
