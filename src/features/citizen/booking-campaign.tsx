import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useSav } from "@/data/store";
import { ageRange, campaignBookingOptions } from "@/domain/rules";
import { Empty } from "@/shared/components/common";
import { Button } from "@/shared/components/ui/button";
import "./unit-schedule.css";
import "./booking-campaign.css";

export function BookingSteps({ current }: { current: 1 | 2 }) {
  return <ol className="panel unit-schedule-steps" aria-label="Etapas do agendamento">
    <li aria-current={current === 1 ? "step" : undefined}><span>1</span> Campanha</li>
    <li aria-current={current === 2 ? "step" : undefined}><span>2</span> Unidade e horário</li>
    <li><span>3</span> Confirmação</li>
  </ol>;
}

export function CitizenBookingCampaign() {
  const { data } = useSav();
  const [params] = useSearchParams();
  const [selectedId, setSelectedId] = useState(params.get("campanha") ?? "");
  const session = data.session;
  const citizen = session?.role === "citizen" ? data.citizens.find((item) => item.id === session.citizenId) : undefined;
  const eligibleCampaigns = citizen ? data.campaigns.filter((campaign) => campaignBookingOptions(data, campaign, citizen).canChoose) : [];
  const selected = eligibleCampaigns.find((campaign) => campaign.id === selectedId);

  return <>
    <header className="unit-schedule-heading">
      <p className="breadcrumb">SAV <span aria-hidden="true">/</span> Cidadão</p>
      <h1>Agendar vacinação</h1>
      <p>Escolha a campanha para iniciar o agendamento.</p>
    </header>
    <BookingSteps current={1} />
    {eligibleCampaigns.length ? <section className="panel booking-campaign">
      <fieldset>
        <legend>Escolha uma campanha</legend>
        <div className="booking-campaign-options">{eligibleCampaigns.map((campaign) => <label key={campaign.id}>
          <input type="radio" name="booking-campaign" checked={selected?.id === campaign.id}
            onChange={() => setSelectedId(campaign.id)} />
          <span><strong>{campaign.name}</strong><small>{campaign.vaccine} · {ageRange(campaign)}</small></span>
        </label>)}</div>
      </fieldset>
      <div className="actions">
        {selected ? <Link className="button button-primary" to={"/cidadao/agendar/" + selected.id}
          state={{ fromCampaignSelection: true }}>Continuar <ArrowRight size={16} aria-hidden="true" /></Link>
          : <Button disabled>Continuar <ArrowRight size={16} aria-hidden="true" /></Button>}
      </div>
    </section> : <section className="stack">
      <Empty>Nenhuma campanha com vagas está disponível para o seu perfil no momento.</Empty>
      <Link className="text-action" to="/cidadao/campanhas">Consultar campanhas</Link>
    </section>}
  </>;
}
