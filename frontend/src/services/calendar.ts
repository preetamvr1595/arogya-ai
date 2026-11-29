/**
 * Calendar integration utilities.
 * Generates 1-click Google Calendar links and downloadable .ics files.
 */

export interface CalendarEventDetails {
  title: string;
  description: string;
  location: string;
  startDate?: Date;
  durationMinutes?: number;
}

function formatDateToICS(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

/** Generate a 1-click Google Calendar web event URL */
export function getGoogleCalendarUrl(event: CalendarEventDetails): string {
  const start = event.startDate || new Date(Date.now() + 30 * 60 * 1000); // default in 30 mins
  const end = new Date(start.getTime() + (event.durationMinutes || 45) * 60 * 1000);

  const startStr = formatDateToICS(start);
  const endStr = formatDateToICS(end);

  const base = "https://calendar.google.com/calendar/render?action=TEMPLATE";
  const params = new URLSearchParams({
    text: event.title,
    dates: `${startStr}/${endStr}`,
    details: event.description,
    location: event.location,
  });

  return `${base}&${params.toString()}`;
}

/** Generate and download an iCalendar (.ics) file for Apple/Outlook/Android */
export function downloadICSFile(event: CalendarEventDetails): void {
  const start = event.startDate || new Date(Date.now() + 30 * 60 * 1000);
  const end = new Date(start.getTime() + (event.durationMinutes || 45) * 60 * 1000);

  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Arogya Connect//Healthcare Companion//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:arogya-${Date.now()}@arogya.ai`,
    `DTSTAMP:${formatDateToICS(new Date())}`,
    `DTSTART:${formatDateToICS(start)}`,
    `DTEND:${formatDateToICS(end)}`,
    `SUMMARY:${event.title.replace(/\n/g, " ")}`,
    `DESCRIPTION:${event.description.replace(/\n/g, "\\n")}`,
    `LOCATION:${event.location.replace(/\n/g, " ")}`,
    "STATUS:CONFIRMED",
    "BEGIN:VALARM",
    "TRIGGER:-PT15M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Reminder: Upcoming Arogya Healthcare Visit",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Arogya_Appointment_${Date.now()}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
