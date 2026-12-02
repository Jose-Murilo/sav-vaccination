import { z } from "zod";
import { today, validDate } from "./dates";
import { isCpf } from "./cpf";

const nonEmpty = z.string().trim().min(1, "Preencha este campo.");
const date = z.string().refine(validDate, "Informe uma data válida.");
const id = z.string().min(1);
const integer = z
  .number({ error: "Informe um número inteiro." })
  .int("Informe um número inteiro.");

export const citizenInput = z.object({
  name: nonEmpty,
  cpf: z
    .string()
    .transform((value) => value.replace(/\D/g, ""))
    .refine(isCpf, "Informe um CPF válido."),
  birthDate: date.refine(
    (value) => value <= today(),
    "A data de nascimento não pode ser futura.",
  ),
  phone: z.string().trim(),
  email: z.email("Informe um e-mail válido.").optional(),
  municipality: nonEmpty.optional(),
});
export const citizenProfileInput = citizenInput.extend({
  email: z.email("Informe um e-mail válido.").trim(),
  municipality: nonEmpty,
});
const citizen = citizenInput.extend({ id });
export const campaignInput = z
  .object({
    name: nonEmpty,
    vaccine: nonEmpty,
    startDate: date,
    endDate: date,
    minAge: integer.min(0, "Informe uma idade a partir de zero."),
    maxAge: integer.min(0, "Informe uma idade a partir de zero.").optional(),
  })
  .refine((value) => value.endDate >= value.startDate, {
    path: ["endDate"],
    message: "A data final deve ser igual ou posterior à inicial.",
  })
  .refine(
    (value) => value.maxAge === undefined || value.maxAge >= value.minAge,
    {
      path: ["maxAge"],
      message: "A idade máxima deve ser igual ou maior que a mínima.",
    },
  );
const campaign = campaignInput.safeExtend({ id, closed: z.boolean() });
export const unitInput = z.object({
  name: nonEmpty,
  address: nonEmpty,
  hours: nonEmpty,
});
const unit = unitInput.extend({ id });
export const slotInput = z.object({
  campaignId: id,
  unitId: id,
  date,
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Informe um horário válido."),
  capacity: integer.min(0, "Informe uma capacidade a partir de zero."),
});
const slot = slotInput.extend({ id });
const appointment = z.object({
  id,
  citizenId: id,
  slotId: id,
  status: z.enum(["scheduled", "attended", "missed", "cancelled"]),
});
const session = z.discriminatedUnion("role", [
  z.object({ role: z.literal("citizen"), citizenId: id }),
  z.object({ role: z.literal("professional") }),
  z.object({ role: z.literal("manager") }),
]);

export const dataSchema = z
  .object({
    citizens: z.array(citizen),
    campaigns: z.array(campaign),
    units: z.array(unit),
    slots: z.array(slot),
    appointments: z.array(appointment),
    session: session.nullable(),
  })
  .refine((data) => {
    const citizens = new Set(data.citizens.map((item) => item.id));
    const campaigns = new Set(data.campaigns.map((item) => item.id));
    const units = new Set(data.units.map((item) => item.id));
    const slots = new Set(data.slots.map((item) => item.id));
    const appointments = new Set(data.appointments.map((item) => item.id));
    return (
      citizens.size === data.citizens.length &&
      campaigns.size === data.campaigns.length &&
      units.size === data.units.length &&
      slots.size === data.slots.length &&
      appointments.size === data.appointments.length &&
      new Set(data.citizens.map((item) => item.cpf)).size === citizens.size &&
      new Set(
        data.slots.map((item) =>
          [item.campaignId, item.unitId, item.date, item.time].join("|"),
        ),
      ).size === slots.size &&
      data.slots.every(
        (item) => campaigns.has(item.campaignId) && units.has(item.unitId),
      ) &&
      data.appointments.every(
        (item) => citizens.has(item.citizenId) && slots.has(item.slotId),
      ) &&
      (data.session?.role !== "citizen" || citizens.has(data.session.citizenId))
    );
  });

export type Citizen = z.infer<typeof citizen>;
export type Campaign = z.infer<typeof campaign>;
export type HealthUnit = z.infer<typeof unit>;
export type TimeSlot = z.infer<typeof slot>;
export type Appointment = z.infer<typeof appointment>;
export type Session = z.infer<typeof session>;
export type Data = z.infer<typeof dataSchema>;
