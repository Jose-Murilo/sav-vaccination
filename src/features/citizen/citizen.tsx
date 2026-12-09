import { BookingSteps } from "./booking-campaign";
import "./unit-schedule.css";
import "./appointments.css";
import { useEffect, useState } from "react";
import { ArrowRight, Building2, CalendarDays, ClipboardList, Clock, MapPin, Plus, Syringe } from "lucide-react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { newId, updateData, useSav } from "@/data/store";
import { dateLabel, longDateLabel, slotTime, today } from "@/domain/dates";
import type { Appointment, Data, TimeSlot } from "@/domain/models";
import {
  ageRange,
  book,
  campaignStatus,
  cancel,
  canChange,
  findCampaignAppointment,
  meetsCampaignAge,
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

export { CitizenProfile } from "./profile";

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
    appointmentId: string;
    action: "details" | "change" | "cancel";
  }>();
  const [confirmation, setConfirmation] = useState("");
  const feedback = useFeedback();
  const [filter, setFilter] = useState<"all" | "next" | "history">("all");
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  if (session?.role !== "citizen") return null;
  const mine = data.appointments
    .filter((item) => item.citizenId === session.citizenId)
    .map((appointment) => ({
      appointment,
      ...appointmentDetails(data, appointment),
    }))
    .sort((a, b) =>
      (a.slot.date + a.slot.time).localeCompare(b.slot.date + b.slot.time),
    );

  const isUpcoming = ({ appointment, slot }: (typeof mine)[number]) =>
    appointment.status === "scheduled" && slotTime(slot.date, slot.time) > now;
  const upcoming = mine.filter(isUpcoming);
  const history = mine.filter((item) => !isUpcoming(item)).reverse();
  const rows = filter === "all" ? [...upcoming, ...history] : filter === "next" ? upcoming : history;
  const details = mine.find(({ appointment }) => appointment.id === dialog?.appointmentId);
  const citizen = data.citizens.find((item) => item.id === session.citizenId);
  return (
    <div className="citizen-appointments">
      <PageHeading
        title="Meus agendamentos"
        description="Acompanhe suas reservas e seu histórico de vacinação."
        action={
          <Link className="button button-primary" to="/cidadao/agendar"><Plus size={16} aria-hidden="true" /> Novo agendamento</Link>
        }
      />
      <Feedback message={confirmation} />
      <div className="panel history-filters" role="group" aria-label="Filtrar agendamentos">
        <Button variant={filter === "all" ? "default" : "outline"} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>Todos os registros</Button>
        <Button variant={filter === "next" ? "default" : "outline"} aria-pressed={filter === "next"} onClick={() => setFilter("next")}>Próximos atendimentos</Button>
        <Button variant={filter === "history" ? "default" : "outline"} aria-pressed={filter === "history"} onClick={() => setFilter("history")}>Histórico: {history.length}</Button>
      </div>
      {rows.length ? <section className="panel table-wrap citizen-appointments-table">
        <table className="data-table">
          <caption className="sr-only">Meus agendamentos</caption>
          <thead><tr><th scope="col">Vacina / campanha</th><th scope="col">Unidade</th><th scope="col">Data</th><th scope="col">Horário</th><th scope="col">Status</th><th scope="col">Ação</th></tr></thead>
          <tbody>{rows.map(({ appointment, campaign, unit, slot }) => <tr key={appointment.id}>
            <td><strong>{campaign.name}</strong><small>{campaign.vaccine}</small></td><td>{unit.name}</td><td>{dateLabel(slot.date)}</td><td>{slot.time}</td>
            <td><Badge tone={appointment.status}>{statusLabels[appointment.status]}</Badge></td>
            <td><Button variant="outline" onClick={() => setDialog({ appointmentId: appointment.id, action: "details" })}>Ver detalhes</Button></td>
          </tr>)}</tbody>
        </table>
        <p className="table-footer">{rows.length} {rows.length === 1 ? "registro" : "registros"}</p>
      </section> : <Empty>{filter === "next" ? "Nenhum atendimento futuro agendado." : filter === "history" ? "Nenhum registro no histórico." : "Você ainda não tem agendamentos."}</Empty>}
      <Feedback message="Cancelamentos e reagendamentos podem ser feitos até 2 horas antes do atendimento." />
      {dialog?.action === "details" && details && <Modal title="Detalhes do agendamento" onClose={() => setDialog(undefined)}>
        <dl className="booking-details">
          <div><dt>Cidadão</dt><dd>{citizen?.name}</dd></div>
          <div><dt>Campanha</dt><dd>{details.campaign.name}</dd></div>
          <div><dt>Vacina</dt><dd>{details.campaign.vaccine}</dd></div>
          <div><dt>Unidade de saúde</dt><dd>{details.unit.name}</dd></div>
          <div><dt>Endereço</dt><dd>{details.unit.address}</dd></div>
          <div><dt>Data e horário</dt><dd>{dateLabel(details.slot.date)} às {details.slot.time}</dd></div>
          <div><dt>Status</dt><dd><Badge tone={details.appointment.status}>{statusLabels[details.appointment.status]}</Badge></dd></div>
        </dl>
        {canChange(details.appointment, details.slot, new Date(now)) ? <div className="actions">
          {campaignStatus(details.campaign) === "open" && <Button onClick={() => setDialog({ ...dialog, action: "change" })}>Reagendar</Button>}
          <Button variant="outline" onClick={() => setDialog({ ...dialog, action: "cancel" })}>Cancelar agendamento</Button>
        </div> : details.appointment.status === "scheduled" && <p>Prazo de alteração encerrado.</p>}
      </Modal>}
      {dialog?.action === "change" && details && (
        <Booking
          campaignId={details.campaign.id}
          previous={details.appointment}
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
                          dialog.appointmentId,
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
    </div>
  );
}

export function CitizenBooking() {
  const { campaignId = "" } = useParams()
  const { state } = useLocation()
  const backPath = state?.fromCampaignSelection === true ? "/cidadao/agendar" : "/cidadao/campanhas"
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
    backPath={backPath} onDone={setReceipt} />
}

function Booking({ campaignId, unitId = "", date = "", previous, onClose, onDone, backPath = "/cidadao/campanhas" }: {
  campaignId: string
  backPath?: string
  unitId?: string
  date?: string
  previous?: Appointment
  onClose?: () => void
  onDone: (message: string) => void
}) {
  const { data } = useSav()
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000)
    return () => window.clearInterval(timer)
  }, [])
  const campaign = data.campaigns.find((item) => item.id === campaignId)
  const slots = campaign && campaignStatus(campaign, today(new Date(now))) === "open"
    ? data.slots.filter((slot) => slot.campaignId === campaignId && slot.id !== previous?.slotId
      && slot.date >= campaign.startDate && slot.date <= campaign.endDate && slotTime(slot.date, slot.time) > now)
    : []
  const units = data.units.filter((unit) => slots.some((slot) => unit.id === slot.unitId))
  const [chosenUnit, setUnitFilter] = useState(units.some((item) => item.id === unitId) ? unitId : units[0]?.id ?? "")
  const unitFilter = units.some((item) => item.id === chosenUnit) ? chosenUnit : ""
  const dates = [...new Set(slots.filter((slot) => slot.unitId === unitFilter).map((slot) => slot.date))].sort()
  const [chosenDate, setDateFilter] = useState(dates.includes(date) ? date : dates[0] ?? "")
  const dateFilter = dates.includes(chosenDate) ? chosenDate : ""
  const [selection, setSelection] = useState<TimeSlot>()
  const [review, setReview] = useState(false)
  const feedback = useFeedback()
  const session = data.session
  if (session?.role !== "citizen") return null

  const shown = slots.filter((slot) => slot.unitId === unitFilter && slot.date === dateFilter)
    .sort((a, b) => a.time.localeCompare(b.time))
  const reviewPage = !onClose && review
  const unit = data.units.find((item) => item.id === (reviewPage && selection ? selection.unitId : unitFilter))
  const unitSchedule = !onClose && !review
  const currentSelection = shown.find((slot) => slot.id === selection?.id && slot.date === selection.date && slot.time === selection.time)
  const citizen = data.citizens.find((item) => item.id === session.citizenId)
  const reservation = campaign && !previous && findCampaignAppointment(data, session.citizenId, campaign.id)
  const matchesAge = (slot: TimeSlot) => !!(citizen && campaign && meetsCampaignAge(citizen, campaign, slot.date))
  const blocked = unitSchedule && (
    !campaign ? "Campanha indisponível." :
    campaignStatus(campaign, today(new Date(now))) === "closed" ? "A campanha está encerrada." :
    reservation ? "Você já tem um agendamento nesta campanha." :
    shown.length > 0 && !shown.some(matchesAge) ? "Confira a faixa etária da campanha." : ""
  )
  const canReview = !!(currentSelection && !blocked && occupied(data, currentSelection.id) < currentSelection.capacity && (!unitSchedule || matchesAge(currentSelection)))
  const title = review ? "Revisar agendamento" : previous ? "Reagendar vacinação" : "Agendar vacinação"
  const bookingPanel = <section className={onClose ? "stack" : unitSchedule ? "panel unit-schedule-card" : "panel booking-panel"}>
      <div className="card-top"><h2>{campaign?.name ?? "Campanha indisponível"}</h2>{campaign && <Badge tone="open">{unitSchedule && campaign.maxAge === undefined ? (campaign.minAge === 0 ? "Todas as idades" : campaign.minAge + " anos ou mais") : ageRange(campaign)}</Badge>}</div>
      {!review && <>
        <div className={unitSchedule ? "unit-schedule-fields" : "filters"}>
          <Field label="Unidade de saúde"><select value={unitFilter} onChange={(event) => {
            const id = event.target.value
            setUnitFilter(id)
            setDateFilter(onClose ? slots.filter((slot) => slot.unitId === id).map((slot) => slot.date).sort()[0] ?? "" : "")
            setSelection(undefined)
          }}><option value="" disabled>Selecione uma unidade</option>{units.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
          <Field label="Data disponível"><select value={dateFilter} onChange={(event) => {
            setDateFilter(event.target.value)
            setSelection(undefined)
          }}><option value="" disabled>Selecione uma data</option>{dates.map((item) => <option key={item} value={item}>{dateLabel(item)}</option>)}</select></Field>
        </div>
        <div className={unitSchedule ? "unit-schedule-time-heading" : undefined}><h3>Horários disponíveis</h3><p>As vagas são atualizadas a cada confirmação.</p></div>
        {shown.length ? <div className="time-options">{shown.map((slot) => {
          const remaining = slot.capacity - occupied(data, slot.id)
          return <button type="button" className="slot-option" key={slot.id} disabled={remaining <= 0 || (unitSchedule && (!!blocked || !matchesAge(slot)))} aria-pressed={currentSelection?.id === slot.id && remaining > 0} onClick={() => setSelection(slot)}>
            <strong>{slot.time}</strong><span>{remaining <= 0 ? "Esgotado" : remaining === 1 ? "1 vaga" : remaining + " vagas"}</span>
          </button>
        })}</div> : <Empty>Sem horários disponíveis para esta campanha.</Empty>}
      </>}
      {review && <p>Confira os dados da reserva antes de confirmar.</p>}
      <Feedback {...feedback} />
      {blocked && <Feedback message={blocked} error />}
    </section>
  const reviewDetails = [
    { label: "Vacina", value: campaign?.vaccine ?? "—", icon: Syringe },
    { label: "Unidade", value: unit?.name ?? "—", icon: Building2 },
    { label: "Endereço", value: unit?.address ?? "—", icon: MapPin },
    { label: "Data e horário", value: selection ? dateLabel(selection.date) + " às " + selection.time : "—", icon: CalendarDays },
  ]
  const form = <div className={onClose ? "stack" : unitSchedule ? "unit-schedule-layout" : "booking-review-layout"}>
    {reviewPage ? <div className="booking-review-main">
      {bookingPanel}
      <section className="panel booking-review-card" aria-labelledby="booking-review-details-title">
        <h2 id="booking-review-details-title">Detalhes do agendamento</h2>
        <dl className="booking-review-details">
          {reviewDetails.map(({ label, value, icon: Icon }) => <div className="booking-review-detail" key={label}>
            <dt><span className="card-icon"><Icon size={20} aria-hidden="true" /></span><span>{label}</span></dt>
            <dd>{value}</dd>
          </div>)}
        </dl>
      </section>
      <section className="panel booking-review-card" aria-labelledby="booking-review-preparation-title">
        <h2 id="booking-review-preparation-title">Prepare-se para o atendimento</h2>
        <div className="booking-review-preparation">
          <div>
            <span className="card-icon"><ClipboardList size={20} aria-hidden="true" /></span>
            <div><h3>Documentos necessários</h3><p>Leve um documento com foto, CPF e sua carteira de vacinação.</p></div>
          </div>
          <div>
            <span className="card-icon"><Clock size={20} aria-hidden="true" /></span>
            <div><h3>Chegue com antecedência</h3><p>Confira o endereço e planeje sua chegada antes do horário agendado.</p></div>
          </div>
        </div>
      </section>
    </div> : bookingPanel}
    <div className={reviewPage ? "booking-review-side" : undefined}>
    <section className={unitSchedule ? "panel unit-schedule-summary" : "panel booking-panel"}>
      <h2>Sua escolha</h2>
      <dl className="booking-details">
        <div><dt>Campanha</dt><dd>{campaign?.name ?? "—"}</dd></div>
        <div><dt>Unidade</dt><dd>{unit?.name ?? "—"}</dd></div>
        {(unit || unitSchedule) && <div><dt>Endereço</dt><dd>{unit?.address ?? "—"}</dd></div>}
        <div><dt>Data e horário</dt><dd>{unitSchedule ? <>{dateFilter ? dateLabel(dateFilter) : "—"}{currentSelection && <> <span>{currentSelection.time}</span></>}</> : selection ? dateLabel(selection.date) + " às " + selection.time : "Selecione um horário"}</dd></div>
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
      </> : <Button disabled={!canReview} onClick={() => { if (currentSelection && slotTime(currentSelection.date, currentSelection.time) > Date.now()) setReview(true); else setNow(Date.now()) }}>Revisar agendamento <ArrowRight size={16} aria-hidden="true" /></Button>}
    </section>
    {unitSchedule && <p className="unit-schedule-advice">Leve um documento com foto, CPF e sua carteira de vacinação.</p>}
    </div>
  </div>
  if (onClose) return <Modal title={title} onClose={onClose}>{form}</Modal>
  if (unitSchedule) return <>
    <header className="unit-schedule-heading">
      <p className="breadcrumb">SAV <span aria-hidden="true">/</span> Cidadão</p>
      <h1>Agendar vacinação</h1>
      <p>Escolha onde e quando você quer receber sua vacina.</p>
    </header>
    <BookingSteps current={2} />
    {form}
    <Link className="text-action unit-schedule-back" to={backPath + (campaign ? "?" + new URLSearchParams({ campanha: campaign.id }) : "")}>← Voltar</Link>
  </>
  return <>
    <PageHeading title={title} description="Confira as informações antes de confirmar sua vacinação." />
    <ol className="panel booking-steps booking-review-steps" aria-label="Etapas do agendamento">
      <li>1. Campanha</li><li aria-current={!review ? "step" : undefined}>2. Unidade e horário</li><li aria-current={review ? "step" : undefined}>3. Revisão</li>
    </ol>
    {form}
  </>
}
