import { useState } from "react";
import { ArrowRight, CalendarDays, MapPin, Plus, Syringe } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { newId, updateData, useSav } from "@/data/store";
import { formatCpf } from "@/domain/cpf";
import { dateLabel, longDateLabel, slotTime } from "@/domain/dates";
import type { Appointment, Campaign, Data, TimeSlot } from "@/domain/models";
import {
  ageRange,
  availableSlots,
  book,
  campaignLabels,
  campaignStatus,
  cancel,
  canChange,
  occupied,
  statusLabels,
} from "@/domain/rules";
import {
  Badge,
  Empty,
  Feedback,
  Field,
  Modal,
  PageHeading,
} from "@/shared/components/common";
import { Button } from "@/shared/components/ui/button";
import { useFeedback } from "@/shared/hooks/use-feedback";

export function CitizenHome() {
  const { data } = useSav()
  const session = data.session
  const citizen = session?.role === 'citizen' ? data.citizens.find((item) => item.id === session.citizenId) : undefined
  const campaigns = data.campaigns.filter((campaign) => campaignStatus(campaign) === 'open')
  const appointments = data.appointments.filter((appointment) => appointment.citizenId === citizen?.id)
  const confirmed = appointments.filter((appointment) => appointment.status === 'scheduled')
  const [now] = useState(Date.now);
  const next = confirmed.map((appointment) => appointmentDetails(data, appointment))
    .filter(({ slot }) => slotTime(slot.date, slot.time) >= now)
    .sort((a, b) => (a.slot.date + a.slot.time).localeCompare(b.slot.date + b.slot.time))[0]
  const metrics = [
    { label: 'Agendamentos confirmados', value: confirmed.length, hint: 'Sua proteção está em dia' },
    { label: 'Doses no histórico', value: appointments.filter((item) => item.status === 'attended').length, hint: 'Cuidado que continua' },
    { label: 'Campanhas ativas', value: campaigns.length, hint: 'Encontre sua próxima vacina' },
  ]

  return <div className="citizen-home">
    <p className="home-breadcrumb">SAV <span aria-hidden="true">/</span> Cidadão</p>
    <div className="home-heading">
      <PageHeading title={`Olá, ${citizen?.name.trim().split(/\s+/).slice(0, 2).join(' ') ?? 'cidadão'} 👋`}
        description="Sua próxima dose de cuidado começa aqui."
        action={<Link className="button button-primary" to="/cidadao/agendar"><Plus size={16} aria-hidden="true" /> Agendar vacinação</Link>} />
    </div>
    <section className="next-appointment" aria-labelledby="next-appointment-title">
      <div className="next-appointment-copy">
        <p className="next-appointment-label">Seu próximo cuidado</p>
        <h2 id="next-appointment-title">{next?.campaign.name ?? 'Nenhum agendamento próximo'}</h2>
        {next ? <>
          <p className="next-date">{longDateLabel(next.slot.date)} <span aria-hidden="true">•</span> {next.slot.time}</p>
          <p className="next-location">{next.unit.name} <span aria-hidden="true">·</span> {next.unit.address}</p>
        </> : <p className="next-location">Consulte as campanhas para escolher uma unidade e um horário.</p>}
      </div>
      <Link className="button button-light" to="/cidadao/agendamentos">Ver meus agendamentos <ArrowRight size={15} aria-hidden="true" /></Link>
    </section>
    <dl className="home-metrics">{metrics.map(({ label, value, hint }) => <div className="home-metric" key={label}>
      <dt>{label}</dt><dd><strong>{value}</strong><span>{hint}</span></dd>
    </div>)}</dl>
    <section className="home-campaigns" aria-labelledby="home-campaigns-title">
      <div className="home-campaigns-heading"><h2 id="home-campaigns-title">Campanhas para você</h2>
        <Link className="text-action" to="/cidadao/campanhas">Ver todas <ArrowRight size={14} aria-hidden="true" /></Link>
      </div>
      {campaigns.length ? <div className="home-campaign-grid">{campaigns.slice(0, 2).map((campaign) =>
        <article className="home-campaign" key={campaign.id}>
          <Badge tone="open">Em andamento</Badge>
          <h3>{campaign.name}</h3>
          <p>{campaign.vaccine} · {ageRange(campaign)}</p>
          <Link className="text-action" to={'/cidadao/campanhas?' + new URLSearchParams({ campanha: campaign.id })}>
            Consultar campanha <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </article>
      )}</div> : <Empty>Nenhuma campanha ativa no momento.</Empty>}
    </section>
  </div>
}

export function CitizenProfile() {
  const { data } = useSav();
  const session = data.session;
  const citizen =
    session?.role === "citizen"
      ? data.citizens.find((item) => item.id === session.citizenId)
      : undefined;
  if (!citizen) return null;
  return (
    <>
      <PageHeading
        title="Meu cadastro"
        description="Dados do cidadão selecionado para a demonstração."
      />
      <dl className="panel detail-grid">
        <div>
          <dt>Nome completo</dt>
          <dd>{citizen.name}</dd>
        </div>
        <div>
          <dt>CPF</dt>
          <dd>{formatCpf(citizen.cpf)}</dd>
        </div>
        <div>
          <dt>Data de nascimento</dt>
          <dd>{dateLabel(citizen.birthDate)}</dd>
        </div>
        <div>
          <dt>Telefone</dt>
          <dd>{citizen.phone || "Não informado"}</dd>
        </div>
      </dl>
    </>
  );
}

export function CitizenCampaigns() {
  const { data } = useSav();
  const [vaccine, setVaccine] = useState("");
  const [params, setParams] = useSearchParams();
  const selectedCampaignId = params.get("campanha");
  const [unitId, setUnitId] = useState("");
  const [date, setDate] = useState("");
  const [booking, setBooking] = useState<Campaign>();
  const [confirmation, setConfirmation] = useState("");
  const matching = (id: string) =>
    availableSlots(data, id).filter(
      (slot) =>
        (!unitId || slot.unitId === unitId) && (!date || slot.date === date),
    );
  const list = data.campaigns
    .map((campaign) => ({ campaign, slots: matching(campaign.id) }))
    .filter(
      ({ campaign, slots }) =>
        (!selectedCampaignId || selectedCampaignId === campaign.id) && (!vaccine || campaign.vaccine === vaccine) &&
        ((!unitId && !date) || slots.length > 0),
    );
  return (
    <>
      <PageHeading
        title="Campanhas de vacinação"
        description="Consulte os períodos, o público indicado e os horários disponíveis."
      />
      <Feedback message={confirmation} />
      <div className="panel filters">
        <Field label="Vacina">
          <select
            value={vaccine}
            onChange={(event) => setVaccine(event.target.value)}
          >
            <option value="">Todas as vacinas</option>
            {[...new Set(data.campaigns.map((item) => item.vaccine))].map(
              (item) => (
                <option key={item}>{item}</option>
              ),
            )}
          </select>
        </Field>
        <Field label="Unidade">
          <select
            value={unitId}
            onChange={(event) => setUnitId(event.target.value)}
          >
            <option value="">Todas as unidades</option>
            {data.units.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Data da vacinação">
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </Field>
        {(selectedCampaignId || vaccine || unitId || date) && (
          <Button
            variant="outline"
            onClick={() => {
              setParams({});
              setVaccine("");
              setUnitId("");
              setDate("");
            }}
          >
            Limpar filtros
          </Button>
        )}
      </div>
      {list.length ? (
        <div className="card-grid">
          {list.map(({ campaign, slots }) => {
            const status = campaignStatus(campaign);
            return (
              <article key={campaign.id} className="panel campaign-card">
                <div className="card-top">
                  <span className="card-icon">
                    <Syringe size={21} aria-hidden="true" />
                  </span>
                  <Badge tone={status}>{campaignLabels[status]}</Badge>
                </div>
                <h2>{campaign.name}</h2>
                <p>
                  {campaign.vaccine} · {ageRange(campaign)}
                </p>
                <p>
                  <CalendarDays size={16} aria-hidden="true" />{" "}
                  {dateLabel(campaign.startDate)} a{" "}
                  {dateLabel(campaign.endDate)}
                </p>
                {status === "open" &&
                  (slots.length ? (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setConfirmation("");
                        setBooking(campaign);
                      }}
                    >
                      Ver horários <ArrowRight size={17} aria-hidden="true" />
                    </Button>
                  ) : (
                    <p>
                      Sem vagas disponíveis. Altere os filtros ou consulte outra
                      campanha.
                    </p>
                  ))}
              </article>
            );
          })}
        </div>
      ) : (
        <Empty>Nenhuma campanha com vagas para os filtros selecionados.</Empty>
      )}
      {booking && (
        <Booking
          campaignId={booking.id}
          unitId={unitId}
          date={date}
          onClose={() => setBooking(undefined)}
          onDone={(text) => {
            setBooking(undefined);
            setConfirmation(text);
          }}
        />
      )}
    </>
  );
}

function appointmentDetails(data: Data, appointment: Appointment) {
  const slot = data.slots.find((item) => item.id === appointment.slotId)!;
  const campaign = data.campaigns.find((item) => item.id === slot.campaignId)!;
  const unit = data.units.find((item) => item.id === slot.unitId)!;
  return { slot, campaign, unit };
}

export function CitizenAppointments() {
  const { data } = useSav();
  const session = data.session;
  const [dialog, setDialog] = useState<{
    appointment: Appointment;
    action: "change" | "cancel";
  }>();
  const [confirmation, setConfirmation] = useState("");
  const feedback = useFeedback();
  if (session?.role !== "citizen") return null;
  const mine = data.appointments
    .filter((item) => item.citizenId === session.citizenId)
    .map((appointment) => ({
      appointment,
      ...appointmentDetails(data, appointment),
    }))
    .sort((a, b) =>
      (b.slot.date + b.slot.time).localeCompare(a.slot.date + a.slot.time),
    );

  const groups = [
    {
      title: "Agendamentos pendentes",
      items: mine.filter(
        ({ appointment }) => appointment.status === "scheduled",
      ),
    },
    {
      title: "Histórico de agendamentos",
      items: mine.filter(
        ({ appointment }) => appointment.status !== "scheduled",
      ),
    },
  ];
  return (
    <>
      <PageHeading
        title="Meus agendamentos"
        description="Consulte suas reservas e o histórico de vacinação."
        action={
          <Link className="button button-outline" to="/cidadao/campanhas">
            Consultar campanhas
          </Link>
        }
      />
      <Feedback message={confirmation} />
      {groups.map(({ title, items }) => (
        <section className="stack" key={title}>
          <h2>{title}</h2>
          {items.length ? (
            items.map(({ appointment, slot, campaign, unit }) => (
              <article className="panel appointment" key={appointment.id}>
                <div className="stack compact">
                  <h3>{campaign.name}</h3>
                  <p>
                    <MapPin size={16} aria-hidden="true" /> {unit.name}
                  </p>
                  <p>
                    <CalendarDays size={16} aria-hidden="true" />{" "}
                    {dateLabel(slot.date)} às {slot.time}
                  </p>
                </div>
                <div className="appointment-actions">
                  <Badge tone={appointment.status}>
                    {statusLabels[appointment.status]}
                  </Badge>
                  {canChange(appointment, slot) && (
                    <div className="actions">
                      {campaignStatus(campaign) === "open" && (
                        <Button
                          variant="outline"
                          onClick={() =>
                            setDialog({ appointment, action: "change" })
                          }
                        >
                          Reagendar
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        onClick={() =>
                          setDialog({ appointment, action: "cancel" })
                        }
                      >
                        Cancelar
                      </Button>
                    </div>
                  )}
                  {appointment.status === "scheduled" &&
                    !canChange(appointment, slot) && (
                      <small className="muted">
                        Prazo de alteração encerrado
                      </small>
                    )}
                </div>
              </article>
            ))
          ) : (
            <Empty>Nenhum agendamento nesta seção.</Empty>
          )}
        </section>
      ))}
      {dialog?.action === "change" && (
        <Booking
          campaignId={appointmentDetails(data, dialog.appointment).campaign.id}
          previous={dialog.appointment}
          onClose={() => setDialog(undefined)}
          onDone={(text) => {
            setDialog(undefined);
            setConfirmation(text);
          }}
        />
      )}
      {dialog?.action === "cancel" && (
        <Modal
          title="Cancelar agendamento?"
          onClose={() => setDialog(undefined)}
        >
          <p>A vaga será liberada para outro cidadão.</p>
          <Feedback {...feedback} />
          <div className="actions">
            <Button
              variant="danger"
              disabled={feedback.busy}
              onClick={async () => {
                if (
                  await feedback.run(
                    () =>
                      updateData((snapshot) =>
                        cancel(
                          snapshot,
                          session.citizenId,
                          dialog.appointment.id,
                        ),
                      ),
                    "",
                  )
                ) {
                  setDialog(undefined);
                  setConfirmation(
                    "Agendamento cancelado. A vaga foi liberada.",
                  );
                }
              }}
            >
              Confirmar cancelamento
            </Button>
            <Button variant="outline" onClick={() => setDialog(undefined)}>
              Voltar
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

function Booking({
  campaignId,
  unitId = "",
  date = "",
  previous,
  onClose,
  onDone,
}: {
  campaignId: string;
  unitId?: string;
  date?: string;
  previous?: Appointment;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const { data } = useSav();
  const [selection, setSelection] = useState<TimeSlot>();
  const [unitFilter, setUnitFilter] = useState(unitId);
  const [dateFilter, setDateFilter] = useState(date);
  const feedback = useFeedback();
  const session = data.session;
  if (session?.role !== "citizen") return null;
  const campaign = data.campaigns.find((item) => item.id === campaignId);
  const slots = availableSlots(data, campaignId).filter(
    (item) =>
      item.id !== previous?.slotId &&
      (!unitFilter || item.unitId === unitFilter) &&
      (!dateFilter || item.date === dateFilter),
  );
  const name = data.units.find((unit) => unit.id === selection?.unitId)?.name;
  const pick = () => setSelection(undefined);
  return (
    <Modal
      title={
        selection
          ? "Revisar agendamento"
          : previous
            ? "Reagendar vacinação"
            : "Escolher unidade e horário"
      }
      onClose={onClose}
    >
      <div className="stack">
        <p>
          <strong>{campaign?.name}</strong>
        </p>
        {!selection ? (
          <>
            <div className="filters">
              <Field label="Unidade">
                <select
                  value={unitFilter}
                  onChange={(event) => setUnitFilter(event.target.value)}
                >
                  <option value="">Todas as unidades</option>
                  {data.units.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Data">
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(event) => setDateFilter(event.target.value)}
                />
              </Field>
            </div>
            {slots.length ? (
              <div className="stack compact">
                {slots.map((slot) => (
                  <button
                    type="button"
                    className="slot-option"
                    key={slot.id}
                    onClick={() => setSelection(slot)}
                  >
                    <strong>
                      {dateLabel(slot.date)} às {slot.time}
                    </strong>
                    <span>
                      {data.units.find((unit) => unit.id === slot.unitId)?.name}{" "}
                      · {slot.capacity - occupied(data, slot.id)} vaga(s)
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <Empty>
                Sem horários disponíveis. Experimente outra unidade ou outra
                data.
              </Empty>
            )}
          </>
        ) : (
          <>
            <p className="confirmation-summary">
              {name}
              <br />
              {dateLabel(selection.date)} às {selection.time} (Brasília)
            </p>
            <div className="actions">
              <Button
                disabled={feedback.busy}
                onClick={async () => {
                  if (
                    await feedback.run(
                      () =>
                        updateData((snapshot) =>
                          book(
                            snapshot,
                            session.citizenId,
                            selection.id,
                            newId(),
                            new Date(),
                            previous?.id,
                          ),
                        ),
                      "",
                    )
                  ) {
                    onDone(
                      `${previous ? "Horário atualizado" : "Agendamento confirmado"}. ${campaign?.name} · ${name} · ${dateLabel(selection.date)} às ${selection.time}.`,
                    );
                  }
                }}
              >
                {previous ? "Confirmar reagendamento" : "Confirmar agendamento"}
              </Button>
              <Button variant="outline" onClick={pick}>
                Escolher outro horário
              </Button>
            </div>
          </>
        )}
        <Feedback {...feedback} />
      </div>
    </Modal>
  );
}
