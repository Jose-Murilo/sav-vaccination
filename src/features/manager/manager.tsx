import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { BarChart3, MapPin, Plus } from "lucide-react";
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
import { Button } from "@/shared/components/ui/button";
import { useFeedback } from "@/shared/hooks/use-feedback";

export function ManagerDashboard() {
  const { data } = useSav();
  const [campaignId, setCampaignId] = useState("");
  const result = indicators(data, campaignId);
  return (
    <>
      <PageHeading
        title="Visão geral"
        description="Acompanhe os atendimentos e a capacidade da rede de vacinação."
      />
      <div className="panel filters">
        <Field label="Campanha">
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
      <Metrics
        values={[
          { label: "Agendamentos", value: result.total },
          { label: "Comparecimentos", value: result.attended },
          { label: "Faltas", value: result.missed },
          { label: "Cancelamentos", value: result.cancelled },
          { label: "Vagas totais", value: result.capacity },
          { label: "Vagas ocupadas", value: result.used },
          { label: "Ocupação", value: result.percent + "%" },
        ]}
      />
      <section className="panel occupancy">
        <div className="card-top">
          <h2>
            <BarChart3 size={21} aria-hidden="true" /> Ocupação de vagas
          </h2>
          <strong>{result.percent}%</strong>
        </div>
        <progress
          value={result.used}
          max={result.capacity || 1}
          aria-label="Ocupação de vagas"
        />
        <p>
          {result.capacity
            ? `${result.used} de ${result.capacity} vagas ocupadas`
            : "Ainda não há vagas configuradas para este filtro."}
        </p>
        {result.total === 0 && (
          <p>Nenhum agendamento registrado para este filtro.</p>
        )}
      </section>
      <div className="actions">
        <Link to="/gestor/campanhas" className="button button-outline">
          Gerenciar campanhas
        </Link>
        <Link to="/gestor/vagas" className="button button-outline">
          Configurar vagas
        </Link>
      </div>
    </>
  );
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
