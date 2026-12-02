import { ageOn, CHANGE_NOTICE_MS, dateLabel, slotTime, today } from "./dates";
import { campaignInput, citizenInput, citizenProfileInput, slotInput, unitInput } from "./models";
import type {
  Appointment,
  Campaign,
  Citizen,
  Data,
  HealthUnit,
  Session,
  TimeSlot,
} from "./models";

type CitizenInput = Omit<Citizen, "id">;
type CampaignInput = Omit<Campaign, "id" | "closed">;
type UnitInput = Omit<HealthUnit, "id">;
type SlotInput = Omit<TimeSlot, "id">;

export const statusLabels = {
  scheduled: "Agendado",
  attended: "Compareceu",
  missed: "Faltou",
  cancelled: "Cancelado",
};
export const campaignLabels = {
  open: "Ativa",
  upcoming: "Em breve",
  closed: "Encerrada",
};

export function campaignStatus(campaign: Campaign, date = today()) {
  if (campaign.closed || date > campaign.endDate) return "closed";
  return date < campaign.startDate ? "upcoming" : "open";
}

export function ageRange(campaign: Campaign) {
  return campaign.maxAge === undefined
    ? `A partir de ${campaign.minAge} anos`
    : `${campaign.minAge} a ${campaign.maxAge} anos`;
}

export function occupied(data: Data, slotId: string) {
  return data.appointments.filter(
    (item) => item.slotId === slotId && item.status !== "cancelled",
  ).length;
}

export function canChange(
  appointment: Appointment,
  slot: TimeSlot,
  now = new Date(),
) {
  return (
    appointment.status === "scheduled" &&
    slotTime(slot.date, slot.time) - now.getTime() >= CHANGE_NOTICE_MS
  );
}

function required<T extends { id: string }>(
  items: T[],
  id: string,
  message: string,
) {
  const item = items.find((entry) => entry.id === id);
  if (!item) throw new Error(message);
  return item;
}

export function selectSession(data: Data, session: Session | null) {
  if (session?.role === "citizen")
    required(data.citizens, session.citizenId, "Cidadão não encontrado.");
  data.session = session;
}

export function registerCitizen(data: Data, input: CitizenInput, id: string) {
  const result = citizenInput.safeParse(input);
  if (!result.success) throw new Error(result.error.issues[0].message);
  if (data.citizens.some((item) => item.cpf === result.data.cpf))
    throw new Error(
      "Este CPF já está cadastrado. Selecione o cadastro existente.",
    );
  data.citizens.push({ id, ...result.data });
}

export function updateCitizenProfile(data: Data, input: CitizenInput, citizenId: string) {
  if (data.session?.role !== "citizen" || data.session.citizenId !== citizenId)
    throw new Error("Você só pode alterar o seu próprio cadastro.");
  const citizen = required(data.citizens, citizenId, "Cidadão não encontrado.");
  const result = citizenProfileInput.safeParse(input);
  if (!result.success) throw new Error(result.error.issues[0].message);
  if (data.citizens.some((item) => item.id !== citizenId && item.cpf === result.data.cpf))
    throw new Error("Este CPF já está cadastrado para outro cidadão.");
  Object.assign(citizen, result.data);
}

export function saveCampaign(
  data: Data,
  input: CampaignInput,
  id: string,
  edit: boolean,
) {
  const result = campaignInput.safeParse(input);
  if (!result.success) throw new Error(result.error.issues[0].message);
  if (edit)
    Object.assign(required(data.campaigns, id, "Campanha não encontrada."), {
      ...result.data,
      maxAge: result.data.maxAge,
    });
  else data.campaigns.push({ id, closed: false, ...result.data });
}

export function closeCampaign(data: Data, id: string) {
  required(data.campaigns, id, "Campanha não encontrada.").closed = true;
}

export function saveUnit(
  data: Data,
  input: UnitInput,
  id: string,
  edit: boolean,
) {
  const result = unitInput.safeParse(input);
  if (!result.success) throw new Error(result.error.issues[0].message);
  if (edit)
    Object.assign(
      required(data.units, id, "Unidade não encontrada."),
      result.data,
    );
  else data.units.push({ id, ...result.data });
}

export function saveSlot(
  data: Data,
  input: SlotInput,
  id: string,
  edit: boolean,
  now = new Date(),
) {
  const result = slotInput.safeParse(input);
  if (!result.success) throw new Error(result.error.issues[0].message);
  const campaign = required(
    data.campaigns,
    input.campaignId,
    "Campanha não encontrada.",
  );
  required(data.units, input.unitId, "Unidade não encontrada.");
  if (campaignStatus(campaign, today(now)) === "closed")
    throw new Error("Esta campanha está encerrada.");
  if (input.date < campaign.startDate || input.date > campaign.endDate)
    throw new Error(
      `Informe uma data entre ${dateLabel(campaign.startDate)} e ${dateLabel(campaign.endDate)}.`,
    );
  const existing = edit
    ? required(data.slots, id, "Horário não encontrado.")
    : undefined;
  if (
    (!existing ||
      existing.date !== input.date ||
      existing.time !== input.time) &&
    slotTime(input.date, input.time) <= now.getTime()
  )
    throw new Error("Informe um horário futuro.");
  const sameSlot = (item: TimeSlot) =>
    item.campaignId === input.campaignId &&
    item.unitId === input.unitId &&
    item.date === input.date &&
    item.time === input.time;
  if (data.slots.some((item) => item.id !== id && sameSlot(item)))
    throw new Error("Este horário já existe. Edite a vaga existente.");
  if (
    existing &&
    data.appointments.some((item) => item.slotId === id) &&
    !sameSlot(existing)
  )
    throw new Error(
      "Para preservar os agendamentos, altere somente a capacidade deste horário.",
    );
  if (input.capacity < occupied(data, id))
    throw new Error(
      "A capacidade não pode ser menor que o número de vagas ocupadas.",
    );
  if (existing) Object.assign(existing, result.data);
  else data.slots.push({ id, ...result.data });
}

export function availableSlots(
  data: Data,
  campaignId: string,
  now = new Date(),
) {
  const campaign = data.campaigns.find((item) => item.id === campaignId);
  if (!campaign || campaignStatus(campaign, today(now)) !== "open") return [];
  const counts = new Map<string, number>();
  for (const appointment of data.appointments) {
    if (appointment.status !== "cancelled")
      counts.set(appointment.slotId, (counts.get(appointment.slotId) ?? 0) + 1);
  }
  return data.slots
    .filter(
      (slot) =>
        slot.campaignId === campaignId &&
        slot.date >= campaign.startDate &&
        slot.date <= campaign.endDate &&
        slotTime(slot.date, slot.time) > now.getTime() &&
        slot.capacity > (counts.get(slot.id) ?? 0),
    )
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

export function meetsCampaignAge(citizen: Pick<Citizen, "birthDate">, campaign: Campaign, date: string) {
  const age = ageOn(citizen.birthDate, date);
  return age >= campaign.minAge && (campaign.maxAge === undefined || age <= campaign.maxAge);
}

export function findCampaignAppointment(data: Data, citizenId: string, campaignId: string, excludedId?: string) {
  const slotIds = new Set(data.slots.filter((slot) => slot.campaignId === campaignId).map((slot) => slot.id));
  return data.appointments.find((item) =>
    item.id !== excludedId && item.citizenId === citizenId && item.status !== "cancelled" && slotIds.has(item.slotId),
  );
}

export function campaignBookingOptions(
  data: Data,
  campaign: Campaign,
  citizen: Citizen | undefined,
  matches: (slot: TimeSlot) => boolean = () => true,
) {
  const now = new Date();
  const currentDate = today(now);
  const status = campaignStatus(campaign, currentDate);
  const slots = availableSlots(data, campaign.id, now).filter(matches);
  const reservation = citizen && findCampaignAppointment(data, citizen.id, campaign.id);
  const referenceDate = currentDate < campaign.startDate ? campaign.startDate : currentDate;
  const eligibleSlots = citizen ? slots.filter((slot) => meetsCampaignAge(citizen, campaign, slot.date)) : slots;
  const eligible = !citizen || (slots.length > 0
    ? eligibleSlots.length > 0
    : meetsCampaignAge(citizen, campaign, referenceDate));

  return {
    status, slots, eligibleSlots, reservation, eligible,
    canChoose: status === "open" && !reservation && eligibleSlots.length > 0,
  } as const;
}

export function book(
  data: Data,
  citizenId: string,
  slotId: string,
  id: string,
  now = new Date(),
  previousId?: string,
) {
  const citizen = required(data.citizens, citizenId, "Cidadão não encontrado.");
  const slot = required(
    data.slots,
    slotId,
    "Horário indisponível. Selecione outro horário.",
  );
  const campaign = required(
    data.campaigns,
    slot.campaignId,
    "Campanha não encontrada.",
  );
  const previous = previousId
    ? changeableAppointment(data, citizenId, previousId, now)
    : undefined;
  if (
    previous &&
    (previous.slotId === slot.id ||
      required(data.slots, previous.slotId, "Horário original não encontrado.")
        .campaignId !== slot.campaignId)
  ) {
    throw new Error("Selecione outro horário da mesma campanha.");
  }
  if (campaignStatus(campaign, today(now)) !== "open")
    throw new Error(
      "A campanha está fora do período de agendamento ou foi encerrada.",
    );
  if (
    slot.date < campaign.startDate ||
    slot.date > campaign.endDate ||
    slotTime(slot.date, slot.time) <= now.getTime()
  )
    throw new Error(
      "Este horário está fora do período disponível. Selecione outro horário.",
    );
  if (!meetsCampaignAge(citizen, campaign, slot.date))
    throw new Error(`Faixa etária da campanha: ${ageRange(campaign)}.`);
  const duplicate = findCampaignAppointment(data, citizenId, campaign.id, previousId);
  if (duplicate) {
    const other = required(
      data.slots,
      duplicate.slotId,
      "Horário não encontrado.",
    );
    throw new Error(
      `Você já tem um registro nesta campanha: ${dateLabel(other.date)} às ${other.time} (${statusLabels[duplicate.status]}). Consulte seus agendamentos.`,
    );
  }
  if (occupied(data, slotId) >= slot.capacity)
    throw new Error("Este horário ficou sem vagas. Selecione outro horário.");
  if (previous) previous.slotId = slotId;
  else data.appointments.push({ id, citizenId, slotId, status: "scheduled" });
}

function changeableAppointment(
  data: Data,
  citizenId: string,
  id: string,
  now: Date,
) {
  const item = required(
    data.appointments.filter((entry) => entry.citizenId === citizenId),
    id,
    "Agendamento não encontrado.",
  );
  const slot = required(data.slots, item.slotId, "Horário não encontrado.");
  if (item.status !== "scheduled")
    throw new Error("Somente agendamentos pendentes podem ser alterados.");
  if (!canChange(item, slot, now))
    throw new Error(
      "Alterações são permitidas até duas horas antes do atendimento.",
    );
  return item;
}

export function cancel(
  data: Data,
  citizenId: string,
  id: string,
  now = new Date(),
) {
  changeableAppointment(data, citizenId, id, now).status = "cancelled";
}

export function recordAttendance(
  data: Data,
  id: string,
  status: "attended" | "missed",
) {
  const appointment = required(
    data.appointments,
    id,
    "Agendamento não encontrado.",
  );
  if (appointment.status !== "scheduled")
    throw new Error("Este agendamento não aceita alterações no atendimento.");
  appointment.status = status;
}

export function indicators(data: Data, campaignId = "") {
  const slots = data.slots.filter(
    (slot) => !campaignId || slot.campaignId === campaignId,
  );
  const ids = new Set(slots.map((slot) => slot.id));
  const appointments = data.appointments.filter((appointment) =>
    ids.has(appointment.slotId),
  );
  const capacity = slots.reduce((total, slot) => total + slot.capacity, 0);
  const cancelled = appointments.filter(
    (item) => item.status === "cancelled",
  ).length;
  const used = appointments.length - cancelled;
  return {
    total: appointments.length,
    attended: appointments.filter((item) => item.status === "attended").length,
    missed: appointments.filter((item) => item.status === "missed").length,
    cancelled,
    capacity,
    used,
    percent: capacity ? Math.round((used / capacity) * 100) : 0,
  };
}
