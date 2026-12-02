import { useState } from "react";
import { ArrowRight, CalendarDays, Plus, Syringe } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { newId, updateData, useSav } from "@/data/store";
import { formatCpf } from "@/domain/cpf";
import { dateLabel, longDateLabel, slotTime } from "@/domain/dates";
import type { Appointment, Data, TimeSlot } from "@/domain/models";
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
                    <Link className="button button-outline" to={"/cidadao/agendar/" + campaign.id + "?" + new URLSearchParams({ unidade: unitId, data: date })}>
                      Ver horários <ArrowRight size={17} aria-hidden="true" />
                    </Link>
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
    action: "details" | "change" | "cancel";
  }>();
  const [confirmation, setConfirmation] = useState("");
  const feedback = useFeedback();
  const [filter, setFilter] = useState<"all" | "next" | "history">("all");
  const [now] = useState(Date.now);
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

  const upcoming = mine.filter(({ appointment, slot }) => appointment.status === "scheduled" && slotTime(slot.date, slot.time) >= now);
  const rows = filter === "all" ? mine : filter === "next" ? upcoming : mine.filter((item) => !upcoming.includes(item));
  const details = dialog ? appointmentDetails(data, dialog.appointment) : undefined;
  return (
    <>
      <PageHeading
        title="Meus agendamentos"
        description="Acompanhe suas reservas e seu histórico de vacinação."
        action={
          <Link className="button button-primary" to="/cidadao/agendar"><Plus size={16} aria-hidden="true" /> Novo agendamento</Link>
        }
      />
      <Feedback message={confirmation} />
      <div className="panel history-filters" aria-label="Filtrar agendamentos">
        <Button variant={filter === "all" ? "default" : "outline"} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>Todos os registros</Button>
        <Button variant={filter === "next" ? "default" : "outline"} aria-pressed={filter === "next"} onClick={() => setFilter("next")}>Próximos atendimentos</Button>
        <Button variant={filter === "history" ? "default" : "outline"} aria-pressed={filter === "history"} onClick={() => setFilter("history")}>Histórico: {mine.length - upcoming.length}</Button>
      </div>
      {rows.length ? <section className="panel table-wrap">
        <table className="data-table">
          <caption className="sr-only">Meus agendamentos</caption>
          <thead><tr><th scope="col">Vacina / campanha</th><th scope="col">Unidade</th><th scope="col">Data</th><th scope="col">Horário</th><th scope="col">Status</th><th scope="col">Ação</th></tr></thead>
          <tbody>{rows.map(({ appointment, campaign, unit, slot }) => <tr key={appointment.id}>
            <td><strong>{campaign.name}</strong><small>{campaign.vaccine}</small></td><td>{unit.name}</td><td>{dateLabel(slot.date)}</td><td>{slot.time}</td>
            <td><Badge tone={appointment.status}>{statusLabels[appointment.status]}</Badge></td>
            <td><Button variant="outline" onClick={() => setDialog({ appointment, action: "details" })}>Ver detalhes</Button></td>
          </tr>)}</tbody>
        </table>
        <p className="table-footer">{rows.length} {rows.length === 1 ? "registro" : "registros"}</p>
      </section> : <Empty>Nenhum agendamento nesta seção.</Empty>}
      <Feedback message="Cancelamentos e reagendamentos podem ser feitos até 2 horas antes do atendimento." />
      {dialog?.action === "details" && details && <Modal title="Detalhes do agendamento" onClose={() => setDialog(undefined)}>
        <dl className="booking-details">
          <div><dt>Campanha</dt><dd>{details.campaign.name}</dd></div>
          <div><dt>Unidade</dt><dd>{details.unit.name} · {details.unit.address}</dd></div>
          <div><dt>Data e horário</dt><dd>{dateLabel(details.slot.date)} às {details.slot.time}</dd></div>
          <div><dt>Status</dt><dd><Badge tone={dialog.appointment.status}>{statusLabels[dialog.appointment.status]}</Badge></dd></div>
        </dl>
        {canChange(dialog.appointment, details.slot) ? <div className="actions">
          {campaignStatus(details.campaign) === "open" && <Button onClick={() => setDialog({ ...dialog, action: "change" })}>Reagendar</Button>}
          <Button variant="outline" onClick={() => setDialog({ ...dialog, action: "cancel" })}>Cancelar agendamento</Button>
        </div> : dialog.appointment.status === "scheduled" && <p>Prazo de alteração encerrado.</p>}
      </Modal>}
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

export function CitizenBooking() {
  const { campaignId = "" } = useParams()
  const [params] = useSearchParams()
  const [receipt, setReceipt] = useState("")
  if (receipt) return <>
    <PageHeading title="Agendamento confirmado" description="Confira os dados da sua reserva." />
    <section className="panel booking-success">
      <Badge tone="attended">Confirmado</Badge>
      <h2>Comprovante de agendamento</h2>
      <p role="status">{receipt}</p>
      <Link className="button button-primary" to="/cidadao/agendamentos">Ver meus agendamentos <ArrowRight size={16} aria-hidden="true" /></Link>
    </section>
  </>
  return <Booking key={campaignId + params.toString()} campaignId={campaignId} unitId={params.get("unidade") ?? ""} date={params.get("data") ?? ""}
    onDone={setReceipt} />
}

function Booking({ campaignId, unitId = "", date = "", previous, onClose, onDone }: {
  campaignId: string
  unitId?: string
  date?: string
  previous?: Appointment
  onClose?: () => void
  onDone: (message: string) => void
}) {
  const { data } = useSav()
  const [now] = useState(Date.now)
  const campaign = data.campaigns.find((item) => item.id === campaignId)
  const slots = campaign && campaignStatus(campaign) === "open"
    ? data.slots.filter((slot) => slot.campaignId === campaignId && slot.id !== previous?.slotId
      && slot.date >= campaign.startDate && slot.date <= campaign.endDate && slotTime(slot.date, slot.time) > now)
    : []
  const units = data.units.filter((unit) => slots.some((slot) => unit.id === slot.unitId))
  const [unitFilter, setUnitFilter] = useState(unitId || units[0]?.id || "")
  const dates = [...new Set(slots.filter((slot) => slot.unitId === unitFilter).map((slot) => slot.date))].sort()
  const [dateFilter, setDateFilter] = useState(date || dates[0] || "")
  const [selection, setSelection] = useState<TimeSlot>()
  const [review, setReview] = useState(false)
  const feedback = useFeedback()
  const session = data.session
  if (session?.role !== "citizen") return null

  const shown = slots.filter((slot) => slot.unitId === unitFilter && slot.date === dateFilter)
    .sort((a, b) => a.time.localeCompare(b.time))
  const unit = data.units.find((item) => item.id === unitFilter)
  const title = review ? "Revisar agendamento" : previous ? "Reagendar vacinação" : "Agendar vacinação"
  const form = <div className={onClose ? "stack" : "booking-layout"}>
    <section className={onClose ? "stack" : "panel booking-panel"}>
      <div className="card-top"><h2>{campaign?.name ?? "Campanha indisponível"}</h2>{campaign && <Badge tone="open">{ageRange(campaign)}</Badge>}</div>
      {!review && <>
        <div className="filters">
          <Field label="Unidade de saúde"><select value={unitFilter} onChange={(event) => {
            const id = event.target.value
            setUnitFilter(id)
            setDateFilter(slots.filter((slot) => slot.unitId === id).map((slot) => slot.date).sort()[0] ?? "")
            setSelection(undefined)
          }}><option value="" disabled>Selecione uma unidade</option>{units.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
          <Field label="Data disponível"><select value={dateFilter} onChange={(event) => {
            setDateFilter(event.target.value)
            setSelection(undefined)
          }}><option value="" disabled>Selecione uma data</option>{dates.map((item) => <option key={item} value={item}>{dateLabel(item)}</option>)}</select></Field>
        </div>
        <div><h3>Horários disponíveis</h3><p>As vagas são atualizadas a cada confirmação.</p></div>
        {shown.length ? <div className="time-options">{shown.map((slot) => {
          const remaining = slot.capacity - occupied(data, slot.id)
          return <button type="button" className="slot-option" key={slot.id} disabled={remaining <= 0} aria-pressed={selection?.id === slot.id} onClick={() => setSelection(slot)}>
            <strong>{slot.time}</strong><span>{remaining <= 0 ? "Esgotado" : remaining === 1 ? "1 vaga" : remaining + " vagas"}</span>
          </button>
        })}</div> : <Empty>Sem horários disponíveis para esta campanha.</Empty>}
      </>}
      {review && <p>Confira os dados da reserva antes de confirmar.</p>}
      <Feedback {...feedback} />
      {!onClose && !review && <Link className="text-action" to="/cidadao/campanhas">Escolher outra campanha</Link>}
    </section>
    <section className="panel booking-panel">
      <h2>Sua escolha</h2>
      <dl className="booking-details">
        <div><dt>Campanha</dt><dd>{campaign?.name ?? "—"}</dd></div>
        <div><dt>Unidade</dt><dd>{unit?.name ?? "—"}</dd></div>
        {unit && <div><dt>Endereço</dt><dd>{unit.address}</dd></div>}
        <div><dt>Data e horário</dt><dd>{selection ? dateLabel(selection.date) + " às " + selection.time : "Selecione um horário"}</dd></div>
      </dl>
      {review && selection ? <>
        <Button disabled={feedback.busy} onClick={async () => {
          const saved = await feedback.run(() => updateData((snapshot) => {
            const current = snapshot.slots.find((slot) => slot.id === selection.id)
            if (!current || current.unitId !== selection.unitId || current.date !== selection.date || current.time !== selection.time) {
              throw new Error("O horário mudou. Volte e selecione um horário atualizado.")
            }
            book(snapshot, session.citizenId, selection.id, newId(), new Date(), previous?.id)
          }), "")
          if (saved) onDone(`${previous ? "Horário atualizado" : "Reserva confirmada"}. ${campaign?.name} · ${unit?.name} · ${dateLabel(selection.date)} às ${selection.time}.`)
        }}>{previous ? "Confirmar reagendamento" : "Confirmar agendamento"}</Button>
        <Button variant="outline" disabled={feedback.busy} onClick={() => setReview(false)}>Escolher outro horário</Button>
      </> : <Button disabled={!selection} onClick={() => setReview(true)}>Revisar agendamento <ArrowRight size={16} aria-hidden="true" /></Button>}
    </section>
  </div>
  if (onClose) return <Modal title={title} onClose={onClose}>{form}</Modal>
  return <>
    <PageHeading title={title} description="Escolha onde e quando você quer receber sua vacina." />
    <ol className="panel booking-steps" aria-label="Etapas do agendamento">
      <li>1. Campanha</li><li aria-current={!review ? "step" : undefined}>2. Unidade e horário</li><li aria-current={review ? "step" : undefined}>3. Revisão</li>
    </ol>
    {form}
    <Feedback message="Leve um documento com foto, CPF e sua carteira de vacinação." />
  </>
}
