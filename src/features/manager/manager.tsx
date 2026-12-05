import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CalendarDays, CalendarCheck, ChartNoAxesColumnIncreasing, CircleCheck, CircleX, MapPin, Plus, Syringe, UserRoundX } from "lucide-react";
import { newId, updateData, useSav } from "@/data/store";
import { dateLabel, shiftDate, today } from "@/domain/dates";
import { campaignInput, slotInput, unitInput } from "@/domain/models";
import type { Campaign, HealthUnit, TimeSlot } from "@/domain/models";
import {
  ageRange,
  campaignLabels,
  campaignStatus,
  closeCampaign,
  indicators,
  occupied,
  saveCampaign,
  saveSlot,
  saveUnit,
} from "@/domain/rules";
import {
  Badge,
  Empty,
  Feedback,
  Field,
  Metrics,
  Modal,
  PageHeading,
} from "@/shared/components/common";
import { DashboardMetrics } from "@/shared/components/dashboard";
import { Button } from "@/shared/components/ui/button";
import { useFeedback } from "@/shared/hooks/use-feedback";

export function ManagerIndicators() {
  return <ManagerDashboard detail />
}

export function ManagerDashboard({ detail = false }: { detail?: boolean }) {
  const { data } = useSav()
  const [campaignId, setCampaignId] = useState("")
  const result = indicators(data, campaignId)
  const campaigns = data.campaigns.filter((item) => !campaignId || item.id === campaignId)
  if (!detail) {
    const activeCount = campaigns.filter((item) => campaignStatus(item) === "open").length
    const links = [
      { to: "/gestor/campanhas", label: "Gerenciar campanhas", icon: Syringe },
      { to: "/gestor/unidades", label: "Gerenciar unidades", icon: MapPin },
      { to: "/gestor/vagas", label: "Configurar vagas", icon: CalendarDays },
    ]
    return <div className="role-dashboard">
      <p className="home-breadcrumb">SAV <span aria-hidden="true">/</span> Gestor</p>
      <div className="home-heading"><PageHeading title="Visão geral" description="Acompanhe as campanhas, os atendimentos e a capacidade da rede."
        action={<Link className="button button-primary" to="/gestor/indicadores"><ChartNoAxesColumnIncreasing size={17} aria-hidden="true" /> Ver indicadores</Link>} /></div>
      <div className="panel dashboard-filter"><Field label="Campanha"><select value={campaignId} onChange={(event) => setCampaignId(event.target.value)}>
        <option value="">Todas as campanhas</option>{data.campaigns.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></Field><p>Os indicadores e a ocupação consideram a campanha selecionada.</p></div>
      <section className="dashboard-hero" aria-labelledby="manager-hero-title">
        <div><p className="next-appointment-label">Gestão da vacinação</p><h2 id="manager-hero-title">Sua rede de saúde em um só lugar</h2>
          <p>{activeCount} {activeCount === 1 ? "campanha ativa" : "campanhas ativas"} · {data.units.length} {data.units.length === 1 ? "unidade cadastrada" : "unidades cadastradas"}</p></div>
        <Link to="/gestor/campanhas" className="button button-light">Ver campanhas <ArrowRight size={16} aria-hidden="true" /></Link>
      </section>
      <DashboardMetrics values={[
        { label: "Agendamentos", value: result.total, hint: "Total de registros", icon: CalendarCheck, tone: "blue" },
        { label: "Comparecimentos", value: result.attended, hint: "Presenças registradas", icon: CircleCheck, tone: "green" },
        { label: "Faltas", value: result.missed, hint: "Ausências registradas", icon: UserRoundX, tone: "amber" },
        { label: "Cancelamentos", value: result.cancelled, hint: "Agendamentos cancelados", icon: CircleX, tone: "red" },
      ]} />
      <div className="dashboard-columns">
        <section className="dashboard-section dashboard-occupancy" aria-labelledby="occupancy-title">
          <div className="card-top"><h2 id="occupancy-title">Ocupação da rede</h2><strong>{result.percent}%</strong></div>
          <p>{result.used} de {result.capacity} vagas ocupadas</p>
          <progress value={result.used} max={result.capacity || 1} aria-label="Ocupação de vagas" />
          <dl><div><dt>Vagas disponíveis</dt><dd>{result.capacity - result.used}</dd></div><div><dt>Total de vagas</dt><dd>{result.capacity}</dd></div></dl>
          <p>Cancelamentos descontados da ocupação.</p>
        </section>
        <section className="dashboard-section" aria-labelledby="manager-actions-title"><h2 id="manager-actions-title">Acesso rápido</h2><p>Gerencie a estrutura das campanhas de vacinação.</p>
          <div className="dashboard-links">{links.map(({ to, label, icon: Icon }) => <Link key={to} to={to}><Icon size={19} aria-hidden="true" />{label}<ArrowRight size={16} aria-hidden="true" /></Link>)}</div>
        </section>
      </div>
      {!result.total && <Feedback message="Nenhum agendamento registrado para este filtro." />}
    </div>
  }
  const latest = shiftDate(today(), 6)
  const weeks = [3, 2, 1, 0].map((offset) => {
    const start = shiftDate(latest, -offset * 7 - 6)
    const end = shiftDate(start, 6)
    const selection = { ...data, slots: data.slots.filter((slot) => slot.date >= start && slot.date <= end) }
    return { start, end, ...indicators(selection, campaignId) }
  })
  const highest = Math.max(1, ...weeks.map((week) => week.total))
  return <>
    <PageHeading title="Indicadores de vacinação"
      description="Resultados consolidados para apoiar as decisões da sua rede." />
    <div className="panel filters"><Field label="Campanha"><select value={campaignId} onChange={(event) => setCampaignId(event.target.value)}>
      <option value="">Todas as campanhas</option>{data.campaigns.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select></Field></div>
    <Metrics values={[
      { label: "Agendamentos", value: result.total }, { label: "Comparecimentos", value: result.attended },
      { label: "Faltas", value: result.missed }, { label: "Cancelamentos", value: result.cancelled },
    ]} />
    <div className="indicator-layout">
      <section className="panel occupancy">
        <h2>Agendamentos e comparecimentos</h2>
        <p className="chart-legend"><span>Agendamentos</span><span>Comparecimentos</span></p>
        <div className="weekly-chart">{weeks.map((week) => <div key={week.start}>
          <div className="chart-columns" role="img" aria-label={dateLabel(week.start) + " a " + dateLabel(week.end) + ": " + week.total + " agendamentos e " + week.attended + " comparecimentos"}>
            <span data-value={week.total} style={{ height: Math.max(2, week.total / highest * 85) + "%" }} />
            <span data-value={week.attended} style={{ height: Math.max(2, week.attended / highest * 85) + "%" }} />
          </div>
          <small>{dateLabel(week.start).slice(0, 5)}</small>
        </div>)}</div>
      </section>
      <section className="panel occupancy">
        <div className="card-top"><h2>Ocupação da rede</h2><strong>{result.percent}%</strong></div>
        <progress value={result.used} max={result.capacity || 1} aria-label="Ocupação de vagas" />
        <p>{result.used} de {result.capacity} vagas ocupadas</p>
        <p>{result.capacity - result.used} vagas livres · Cancelamentos descontados da ocupação.</p>
      </section>
    </div>
    <section className="panel table-wrap">
      <h2 className="table-heading">Detalhamento por campanha</h2>
      {campaigns.length ? <table className="data-table">
        <caption className="sr-only">Indicadores por campanha</caption>
        <thead><tr><th scope="col">Campanha</th><th scope="col">Agendamentos</th><th scope="col">Comparecimentos</th><th scope="col">Faltas</th><th scope="col">Cancelamentos</th></tr></thead>
        <tbody>{campaigns.map((item) => {
          const counts = indicators(data, item.id)
          return <tr key={item.id}><th scope="row">{item.name}</th><td>{counts.total}</td><td>{counts.attended}</td><td>{counts.missed}</td><td>{counts.cancelled}</td></tr>
        })}</tbody>
      </table> : <Empty>Nenhuma campanha cadastrada.</Empty>}
    </section>
    {!result.total && <Feedback message="Nenhum agendamento registrado para este filtro." />}
  </>
}

export function ManagerCampaigns() {
  const { data } = useSav();
  const [edit, setEdit] = useState<Campaign | "new">();
  const [closing, setClosing] = useState<Campaign>();
  const [message, setMessage] = useState("");
  const feedback = useFeedback();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const list = data.campaigns.filter((item) =>
    (!filter || campaignStatus(item) === filter) &&
    (item.name + " " + item.vaccine).toLocaleLowerCase("pt-BR").includes(query.trim().toLocaleLowerCase("pt-BR")),
  );
  return (
    <>
      <PageHeading
        title="Campanhas de vacinação"
        description="Crie, acompanhe e mantenha as campanhas da sua rede atualizadas."
        action={
          <Button onClick={() => setEdit("new")}>
            <Plus size={18} aria-hidden="true" /> Nova campanha
          </Button>
        }
      />
      <Feedback message={message} />
      <div className="panel filters">
      <Field label="Nome ou vacina"><input type="search" placeholder="Buscar campanha…" value={query} onChange={(event) => setQuery(event.target.value)} /></Field>
      <Field label="Status"><select value={filter} onChange={(event) => setFilter(event.target.value)}>
        <option value="">Todos os status</option>
        {Object.entries(campaignLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></Field>
    </div>
    {list.length ? <div className="panel table-wrap"><table className="data-table">
      <caption className="sr-only">Campanhas de vacinação</caption>
      <thead><tr><th scope="col">Campanha / vacina</th><th scope="col">Público-alvo</th><th scope="col">Período</th><th scope="col">Status</th><th scope="col">Ações</th></tr></thead>
      <tbody>{list.map((item) => {
        const status = campaignStatus(item)
        return <tr key={item.id}>
          <td data-label="Campanha / vacina"><strong>{item.name}</strong><small>{item.vaccine}</small></td>
          <td data-label="Público-alvo">{ageRange(item)}</td>
          <td data-label="Período">{dateLabel(item.startDate)} a {dateLabel(item.endDate)}</td>
          <td data-label="Status"><Badge tone={status}>{status === 'open' ? 'Em andamento' : campaignLabels[status]}</Badge></td>
          <td data-label="Ações"><div className="actions">
            <Button variant="outline" onClick={() => setEdit(item)}>Editar</Button>
            {status !== 'closed' && <Button variant="outline" onClick={() => setClosing(item)}>Encerrar</Button>}
          </div></td>
        </tr>
      })}</tbody>
    </table></div> : <Empty>Nenhuma campanha encontrada para os filtros selecionados.</Empty>}
      {edit && (
        <Modal
          title={edit === "new" ? "Nova campanha" : "Editar campanha"}
          onClose={() => setEdit(undefined)}
        >
          <CampaignForm
            campaign={edit === "new" ? undefined : edit}
            onDone={(text) => {
              setMessage(text);
              setEdit(undefined);
            }}
          />
        </Modal>
      )}
      {closing && (
        <Modal title="Encerrar campanha?" onClose={() => setClosing(undefined)}>
          <p>
            {closing.name} deixará de aceitar novos agendamentos. As reservas
            existentes serão preservadas.
          </p>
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
                        closeCampaign(snapshot, closing.id),
                      ),
                    "",
                  )
                ) {
                  setClosing(undefined);
                  setMessage("Campanha encerrada.");
                }
              }}
            >
              Confirmar encerramento
            </Button>
            <Button variant="outline" onClick={() => setClosing(undefined)}>
              Voltar
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

function CampaignForm({
  campaign,
  onDone,
}: {
  campaign?: Campaign;
  onDone: (text: string) => void;
}) {
  const feedback = useFeedback();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Omit<Campaign, "id" | "closed">>({
    resolver: zodResolver(campaignInput),
    defaultValues: campaign ?? {
      name: "",
      vaccine: "",
      startDate: today(),
      endDate: shiftDate(today(), 30),
      minAge: 0,
    },
  });
  return (
    <form
      className="stack"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        if (
          await feedback.run(
            () =>
              updateData((data) =>
                saveCampaign(data, values, campaign?.id ?? newId(), !!campaign),
              ),
            "",
          )
        )
          onDone(campaign ? "Campanha atualizada." : "Campanha cadastrada.");
      })}
    >
      <Field label="Nome da campanha" error={errors.name?.message}>
        <input aria-invalid={!!errors.name} {...register("name")} />
      </Field>
      <Field label="Vacina" error={errors.vaccine?.message}>
        <input aria-invalid={!!errors.vaccine} {...register("vaccine")} />
      </Field>
      <div className="form-row">
        <Field label="Data inicial" error={errors.startDate?.message}>
          <input
            type="date"
            aria-invalid={!!errors.startDate}
            {...register("startDate")}
          />
        </Field>
        <Field label="Data final" error={errors.endDate?.message}>
          <input
            type="date"
            aria-invalid={!!errors.endDate}
            {...register("endDate")}
          />
        </Field>
      </div>
      <div className="form-row">
        <Field label="Idade mínima" error={errors.minAge?.message}>
          <input
            type="number"
            min="0"
            aria-invalid={!!errors.minAge}
            {...register("minAge", { valueAsNumber: true })}
          />
        </Field>
        <Field label="Idade máxima (opcional)" error={errors.maxAge?.message}>
          <input
            type="number"
            min="0"
            aria-invalid={!!errors.maxAge}
            {...register("maxAge", {
              setValueAs: (value: string) =>
                value === "" ? undefined : Number(value),
            })}
          />
        </Field>
      </div>
      <Feedback {...feedback} />
      <Button type="submit" disabled={feedback.busy}>
        Salvar campanha
      </Button>
    </form>
  );
}

export function ManagerUnits() {
  const { data } = useSav();
  const [edit, setEdit] = useState<HealthUnit | "new">();
  const [message, setMessage] = useState("");
  return (
    <>
      <PageHeading
        title="Unidades de saúde"
        description="Gerencie os locais de atendimento e seus horários de funcionamento."
        action={
          <Button onClick={() => setEdit("new")}>
            <Plus size={18} aria-hidden="true" /> Cadastrar unidade
          </Button>
        }
      />
      <Feedback message={message} />
      {data.units.length ? (
        <div className="card-grid">
          {data.units.map((unit) => (
            <article key={unit.id} className="panel campaign-card">
              <span className="card-icon">
                <MapPin size={21} aria-hidden="true" />
              </span>
              <h2>{unit.name}</h2>
              <p>{unit.address}</p>
              <p>{unit.hours}</p>
              <Button variant="outline" onClick={() => setEdit(unit)}>
                Editar unidade
              </Button>
            </article>
          ))}
        </div>
      ) : (
        <Empty>Nenhuma unidade cadastrada.</Empty>
      )}
      {edit && (
        <Modal
          title={edit === "new" ? "Cadastrar unidade" : "Editar unidade"}
          onClose={() => setEdit(undefined)}
        >
          <UnitForm
            unit={edit === "new" ? undefined : edit}
            onDone={(text) => {
              setMessage(text);
              setEdit(undefined);
            }}
          />
        </Modal>
      )}
    </>
  );
}

function UnitForm({
  unit,
  onDone,
}: {
  unit?: HealthUnit;
  onDone: (text: string) => void;
}) {
  const feedback = useFeedback();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Omit<HealthUnit, "id">>({
    resolver: zodResolver(unitInput),
    defaultValues: unit ?? { name: "", address: "", hours: "" },
  });
  return (
    <form
      className="stack"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        if (
          await feedback.run(
            () =>
              updateData((data) =>
                saveUnit(data, values, unit?.id ?? newId(), !!unit),
              ),
            "",
          )
        )
          onDone(unit ? "Unidade atualizada." : "Unidade cadastrada.");
      })}
    >
      <Field label="Nome da unidade" error={errors.name?.message}>
        <input aria-invalid={!!errors.name} {...register("name")} />
      </Field>
      <Field label="Endereço" error={errors.address?.message}>
        <input aria-invalid={!!errors.address} {...register("address")} />
      </Field>
      <Field label="Horário de funcionamento" error={errors.hours?.message}>
        <input aria-invalid={!!errors.hours} {...register("hours")} />
      </Field>
      <Feedback {...feedback} />
      <Button type="submit" disabled={feedback.busy}>
        Salvar unidade
      </Button>
    </form>
  );
}

export function ManagerSlots() {
  const { data } = useSav();
  const [edit, setEdit] = useState<TimeSlot | "new">();
  const [campaignId, setCampaignId] = useState("");
  const [message, setMessage] = useState("");
  const slots = data.slots
    .filter((item) => !campaignId || item.campaignId === campaignId)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const hasCampaigns = data.campaigns.some(
    (item) => campaignStatus(item) !== "closed",
  );
  const canConfigure = hasCampaigns && data.units.length > 0;
  return (
    <>
      <PageHeading
        title="Vagas"
        description="Configure a capacidade por campanha, unidade e horário."
        action={
          <Button disabled={!canConfigure} onClick={() => setEdit("new")}>
            <Plus size={18} aria-hidden="true" /> Configurar vaga
          </Button>
        }
      />
      {!canConfigure && (
        <Feedback message="Cadastre uma unidade e uma campanha vigente ou futura para configurar vagas." />
      )}
      <Feedback message={message} />
      <div className="panel filters">
        <Field label="Filtrar por campanha">
          <select
            value={campaignId}
            onChange={(event) => setCampaignId(event.target.value)}
          >
            <option value="">Todas as campanhas</option>
            {data.campaigns.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {slots.length ? (
        <div className="panel table-wrap">
          <table className="data-table">
            <caption className="sr-only">Vagas por campanha e unidade</caption>
            <thead>
              <tr>
                <th scope="col">Campanha e unidade</th>
                <th scope="col">Data e horário</th>
                <th scope="col">Capacidade</th>
                <th scope="col">Ocupadas</th>
                <th scope="col">Disponíveis</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {slots.map((slot) => {
                const used = occupied(data, slot.id);
                const campaign = data.campaigns.find(
                  (item) => item.id === slot.campaignId,
                )!;
                const unit = data.units.find(
                  (item) => item.id === slot.unitId,
                )!;
                return (
                  <tr key={slot.id}>
                    <td data-label="Campanha e unidade">
                      <strong>{campaign.name}</strong>
                      <small>{unit.name}</small>
                    </td>
                    <td data-label="Data e horário">
                      {dateLabel(slot.date)} · {slot.time}
                    </td>
                    <td data-label="Capacidade">{slot.capacity}</td>
                    <td data-label="Ocupadas">{used}</td>
                    <td data-label="Disponíveis">{slot.capacity - used}</td>
                    <td data-label="Ações">
                      {campaignStatus(campaign) === "closed" ? (
                        "Encerrada"
                      ) : (
                        <Button variant="outline" onClick={() => setEdit(slot)}>
                          Editar
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>Nenhuma vaga configurada para este filtro.</Empty>
      )}
      {edit && (
        <Modal
          title={edit === "new" ? "Configurar vaga" : "Editar capacidade"}
          onClose={() => setEdit(undefined)}
        >
          <SlotForm
            slot={edit === "new" ? undefined : edit}
            campaignId={campaignId}
            onDone={(text) => {
              setMessage(text);
              setEdit(undefined);
            }}
          />
        </Modal>
      )}
    </>
  );
}

function SlotForm({
  slot,
  campaignId,
  onDone,
}: {
  slot?: TimeSlot;
  campaignId: string;
  onDone: (text: string) => void;
}) {
  const { data } = useSav();
  const feedback = useFeedback();
  const campaigns = data.campaigns.filter(
    (item) => campaignStatus(item) !== "closed",
  );
  const selected =
    campaigns.find((item) => item.id === campaignId) ?? campaigns[0];
  const hasAppointments =
    !!slot && data.appointments.some((item) => item.slotId === slot.id);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Omit<TimeSlot, "id">>({
    resolver: zodResolver(slotInput),
    defaultValues: slot ?? {
      campaignId: selected?.id ?? "",
      unitId: data.units[0]?.id ?? "",
      date:
        selected && selected.startDate > today() ? selected.startDate : today(),
      time: "09:00",
      capacity: 5,
    },
  });
  return (
    <form
      className="stack"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        if (
          await feedback.run(
            () =>
              updateData((snapshot) =>
                saveSlot(snapshot, values, slot?.id ?? newId(), !!slot),
              ),
            "",
          )
        )
          onDone(slot ? "Vaga atualizada." : "Vaga publicada.");
      })}
    >
      {hasAppointments && (
        <p className="muted">
          Este horário tem reservas. Somente a capacidade pode ser alterada.
        </p>
      )}
      <Field label="Campanha" error={errors.campaignId?.message}>
        <select aria-invalid={!!errors.campaignId} {...register("campaignId")}>
          {campaigns.map((item) => (
            <option
              key={item.id}
              value={item.id}
              disabled={hasAppointments && item.id !== slot?.campaignId}
            >
              {item.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Unidade" error={errors.unitId?.message}>
        <select aria-invalid={!!errors.unitId} {...register("unitId")}>
          {data.units.map((item) => (
            <option
              key={item.id}
              value={item.id}
              disabled={hasAppointments && item.id !== slot?.unitId}
            >
              {item.name}
            </option>
          ))}
        </select>
      </Field>
      <div className="form-row">
        <Field label="Data" error={errors.date?.message}>
          <input
            type="date"
            readOnly={hasAppointments}
            aria-invalid={!!errors.date}
            {...register("date")}
          />
        </Field>
        <Field label="Horário de Brasília" error={errors.time?.message}>
          <input
            type="time"
            readOnly={hasAppointments}
            aria-invalid={!!errors.time}
            {...register("time")}
          />
        </Field>
      </div>
      <Field label="Quantidade de vagas" error={errors.capacity?.message}>
        <input
          type="number"
          min="0"
          aria-invalid={!!errors.capacity}
          {...register("capacity", { valueAsNumber: true })}
        />
      </Field>
      <Feedback {...feedback} />
      <Button type="submit" disabled={feedback.busy}>
        Salvar vaga
      </Button>
    </form>
  );
}
