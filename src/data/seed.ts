import { shiftDate, today } from "@/domain/dates";
import type { Data } from "@/domain/models";

function demoCpf(base: string) {
  const digit = (value: string) =>
    (([...value].reduce(
      (sum, item, index) => sum + Number(item) * (value.length + 1 - index),
      0,
    ) *
      10) %
      11) %
    10;
  const first = base + digit(base);
  return first + digit(first);
}

export function seedData(now = new Date()): Data {
  const day = today(now);
  const date = (offset: number) => shiftDate(day, offset);
  return {
    session: null,
    citizens: [
      {
        id: "ana",
        name: "Ana Paula Silva",
        cpf: demoCpf("000000001"),
        birthDate: "1992-08-14",
        phone: "",
      },
      {
        id: "joao",
        name: "João Pereira",
        cpf: demoCpf("000000002"),
        birthDate: "1985-03-23",
        phone: "",
      },
      {
        id: "carlos",
        name: "Carlos Santos",
        cpf: demoCpf("000000003"),
        birthDate: "1954-11-08",
        phone: "",
      },
    ],
    campaigns: [
      {
        id: "flu",
        name: "Influenza " + day.slice(0, 4),
        vaccine: "Influenza",
        startDate: date(-14),
        endDate: date(60),
        minAge: 18,
        closed: false,
      },
      {
        id: "covid",
        name: "COVID-19 · Reforço",
        vaccine: "Covid-19",
        startDate: date(-7),
        endDate: date(50),
        minAge: 18,
        closed: false,
      },
      {
        id: "hpv",
        name: "HPV · Proteção na adolescência",
        vaccine: "HPV",
        startDate: date(-8),
        endDate: date(30),
        minAge: 9,
        maxAge: 14,
        closed: false,
      },
      {
        id: "multi",
        name: "Multivacinação " + day.slice(0, 4),
        vaccine: "Multivacinação",
        startDate: date(-50),
        endDate: date(-14),
        minAge: 0,
        closed: false,
      },
    ],
    units: [
      {
        id: "central",
        name: "UBS Centro",
        address: "Rua da Saúde, 100 — Centro",
        hours: "Segunda a sexta, 8h às 17h",
      },
      {
        id: "park",
        name: "UBS Parque Verde",
        address: "Avenida das Acácias, 250 — Parque Verde",
        hours: "Segunda a sexta, 8h às 16h",
      },
    ],
    slots: [
      {
        id: "today",
        campaignId: "flu",
        unitId: "central",
        date: day,
        time: "09:00",
        capacity: 5,
      },
      {
        id: "tomorrow",
        campaignId: "flu",
        unitId: "central",
        date: date(1),
        time: "09:00",
        capacity: 5,
      },
      {
        id: "later",
        campaignId: "flu",
        unitId: "park",
        date: date(2),
        time: "10:00",
        capacity: 4,
      },
      {
        id: "covid-next",
        campaignId: "covid",
        unitId: "central",
        date: date(1),
        time: "11:00",
        capacity: 4,
      },
      {
        id: "covid-park",
        campaignId: "covid",
        unitId: "park",
        date: date(3),
        time: "14:00",
        capacity: 6,
      },
      {
        id: "hpv-next",
        campaignId: "hpv",
        unitId: "park",
        date: date(2),
        time: "14:00",
        capacity: 6,
      },
      {
        id: "past",
        campaignId: "multi",
        unitId: "central",
        date: date(-20),
        time: "09:00",
        capacity: 8,
      },
    ],
    appointments: [
      { id: "demo-1", citizenId: "joao", slotId: "today", status: "scheduled" },
      {
        id: "demo-2",
        citizenId: "ana",
        slotId: "covid-next",
        status: "scheduled",
      },
      { id: "demo-3", citizenId: "ana", slotId: "past", status: "attended" },
      { id: "demo-4", citizenId: "joao", slotId: "past", status: "missed" },
      {
        id: "demo-5",
        citizenId: "carlos",
        slotId: "later",
        status: "cancelled",
      },
    ],
  };
}
