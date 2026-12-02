import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useSav } from "@/data/store";
import { dateLabel, today } from "@/domain/dates";
import type { Campaign } from "@/domain/models";
import { ageRange, availableSlots, campaignLabels, campaignStatus, findCampaignAppointment, meetsCampaignAge, occupied } from "@/domain/rules";
import { Badge, Empty, Field, Modal } from "@/shared/components/common";
import { Button } from "@/shared/components/ui/button";
import "./campaigns.css";

const emptyFilters = { vaccine: "", unitId: "", month: "" };
const shortDate = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", timeZone: "UTC" });

function periodLabel(campaign: Campaign) {
  const format = (date: string) => shortDate.formatToParts(new Date(date + "T12:00:00Z"))
    .filter(({ type }) => type === "day" || type === "month")
    .map(({ value }) => value.replace(".", "")).join(" ");
  const startYear = campaign.startDate.slice(0, 4);
  const endYear = campaign.endDate.slice(0, 4);
  return format(campaign.startDate) + (startYear === endYear ? "" : " " + startYear)
    + " a " + format(campaign.endDate) + " " + endYear;
}

export function CitizenCampaigns() {
  const { data } = useSav();
  const [params] = useSearchParams();
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const [detailsId, setDetailsId] = useState("");
  const session = data.session;
  const citizen = session?.role === "citizen" ? data.citizens.find((item) => item.id === session.citizenId) : undefined;
  const selectedCampaignId = params.get("campanha");
  const rows = data.campaigns.flatMap((campaign) => {
    if ((selectedCampaignId && selectedCampaignId !== campaign.id) || (filters.vaccine && filters.vaccine !== campaign.vaccine)) return [];
    if (filters.month && (campaign.startDate.slice(0, 7) > filters.month || campaign.endDate.slice(0, 7) < filters.month)) return [];

    const matches = (slot: { unitId: string; date: string }) =>
      (!filters.unitId || slot.unitId === filters.unitId) && (!filters.month || slot.date.startsWith(filters.month));
    const configured = data.slots.filter((slot) => slot.campaignId === campaign.id && matches(slot));
    if (filters.unitId && !configured.length) return [];

    const status = campaignStatus(campaign);
    const slots = availableSlots(data, campaign.id).filter(matches);
    const count = slots.reduce((sum, slot) => sum + slot.capacity - occupied(data, slot.id), 0);
    const reservation = citizen && findCampaignAppointment(data, citizen.id, campaign.id);
    const referenceDate = today() < campaign.startDate ? campaign.startDate : today();
    const eligible = !citizen || (slots.length
      ? slots.some((slot) => meetsCampaignAge(citizen, campaign, slot.date))
      : meetsCampaignAge(citizen, campaign, referenceDate));

    let context = "Campanha ainda não iniciada";
    if (status === "closed") context = "Campanha encerrada";
    else if (status === "open") {
      if (reservation) context = "Você já tem um agendamento";
      else if (!eligible) context = "Confira a faixa etária";
      else context = count === 1 ? "1 vaga disponível" : count ? count + " vagas disponíveis" : "Sem vagas disponíveis";
    }
    return [{ campaign, status, slots, reservation, eligible, context } as const];
  });

  const details = rows.find(({ campaign }) => campaign.id === detailsId);
  const existingSlot = data.slots.find((slot) => slot.id === details?.reservation?.slotId);

  return <div className="citizen-campaigns">
    <header className="campaigns-heading">
      <p className="campaigns-breadcrumb">SAV <span aria-hidden="true">/</span> Cidadão</p>
      <h1>Campanhas de vacinação</h1>
      <p>Encontre a campanha certa para a sua fase da vida.</p>
    </header>

    <form className="panel campaign-filters" onSubmit={(event) => { event.preventDefault(); setFilters(draft); }}>
      <Field label="Vacina"><select value={draft.vaccine} onChange={(event) => setDraft({ ...draft, vaccine: event.target.value })}>
        <option value="">Todas as vacinas</option>
        {[...new Set(data.campaigns.map((campaign) => campaign.vaccine))].map((vaccine) => <option key={vaccine}>{vaccine}</option>)}
      </select></Field>
      <Field label="Unidade"><select value={draft.unitId} onChange={(event) => setDraft({ ...draft, unitId: event.target.value })}>
        <option value="">Todas as unidades</option>
        {data.units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
      </select></Field>
      <Field label="Período"><input type="month" value={draft.month} onChange={(event) => setDraft({ ...draft, month: event.target.value })} /></Field>
      <Button type="submit">Filtrar</Button>
    </form>

    <p className="campaigns-count" role="status">{rows.length} {rows.length === 1 ? "campanha encontrada" : "campanhas encontradas"}</p>

    {rows.length ? <div className="citizen-campaign-grid">{rows.map(({ campaign, status, slots, reservation, eligible, context }) => {
      const canChoose = status === "open" && !reservation && eligible && slots.length > 0;
      const query = new URLSearchParams();
      if (filters.unitId) query.set("unidade", filters.unitId);
      if (filters.month && slots[0]) {
        query.set("data", slots[0].date);
        query.set("unidade", slots[0].unitId);
      }
      const primary = status === "open";
      return <article className="panel citizen-campaign-card" key={campaign.id}>
        <Badge tone={status}>{status === "open" ? "Em andamento" : campaignLabels[status]}</Badge>
        <h2>{campaign.name}</h2>
        <p>{campaign.minAge === 0 && campaign.maxAge === undefined ? "Todas as idades" : ageRange(campaign)} <span aria-hidden="true">·</span> {periodLabel(campaign)}</p>
        <p className="campaign-context">{context}</p>
        {canChoose ? <Link className="button button-primary"
          to={"/cidadao/agendar/" + campaign.id + (query.size ? "?" + query.toString() : "")}>Escolher campanha <ArrowRight size={16} aria-hidden="true" /></Link>
          : <Button variant={primary ? "default" : "outline"} onClick={() => setDetailsId(campaign.id)}>
            {primary ? <>Escolher campanha <ArrowRight size={16} aria-hidden="true" /></> : "Ver campanha"}
          </Button>}
      </article>;
    })}</div> : <Empty>Nenhuma campanha encontrada. Altere os filtros para fazer outra consulta.</Empty>}

    {details && <Modal title={details.context} onClose={() => setDetailsId("")}>
      <p><strong>{details.campaign.name}</strong> · {details.campaign.vaccine}</p>
      <p>{ageRange(details.campaign)} · {periodLabel(details.campaign)}</p>
      {details.status === "open" && details.reservation && <>
        {existingSlot && <p>{data.units.find((unit) => unit.id === existingSlot.unitId)?.name} · {dateLabel(existingSlot.date)} às {existingSlot.time}</p>}
        <Link className="button button-primary" to="/cidadao/agendamentos">Ver meus agendamentos</Link>
      </>}
      {details.status === "open" && !details.reservation && !details.eligible && <p>Escolha uma campanha compatível com sua idade na data da vacinação.</p>}
      <Button variant="outline" onClick={() => setDetailsId("")}>Voltar às campanhas</Button>
    </Modal>}
  </div>;
}
