import { isExists } from "date-fns";

export const TIME_ZONE = "America/Sao_Paulo";
export const CHANGE_NOTICE_MS = 2 * 60 * 60 * 1000;

export function today(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  return ["year", "month", "day"]
    .map((type) => parts.find((part) => part.type === type)?.value)
    .join("-");
}

export function shiftDate(date: string, days: number) {
  const shifted = new Date(date + "T12:00:00Z");
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}

export function dateLabel(date: string) {
  return date.split("-").reverse().join("/");
}

export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  return year >= 1900 && isExists(year, month - 1, day);
}

export function slotTime(date: string, time: string) {
  // Brasília uses UTC−03:00 for the appointment dates in this prototype.
  return Date.parse(date + "T" + time + ":00-03:00");
}

export function ageOn(birthDate: string, date: string) {
  return (
    Number(date.slice(0, 4)) -
    Number(birthDate.slice(0, 4)) -
    Number(date.slice(5) < birthDate.slice(5))
  );
}

export function longDateLabel(date: string) {
  const value = new Date(date + "T12:00:00-03:00");
  const options = { timeZone: TIME_ZONE } as const;
  const day = new Intl.DateTimeFormat("pt-BR", { ...options, day: "numeric", month: "short", year: "numeric" })
    .formatToParts(value)
    .filter((part) => part.type !== "literal")
    .map((part) => part.value.replace(".", ""))
    .join(" ");
  const weekday = new Intl.DateTimeFormat("pt-BR", { ...options, weekday: "long" }).format(value);
  return day + " · " + weekday.charAt(0).toUpperCase() + weekday.slice(1);
}
