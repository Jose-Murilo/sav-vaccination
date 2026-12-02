import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { z } from "zod";
import { useSav, updateData, newId } from "@/data/store";
import { citizenInput, type Session } from "@/domain/models";
import { formatCpf } from "@/domain/cpf";
import { today } from "@/domain/dates";
import { registerCitizen, selectSession } from "@/domain/rules";
import { Field, Feedback, Modal } from "@/shared/components/common";
import { Button } from "@/shared/components/ui/button";
import { useFeedback } from "@/shared/hooks/use-feedback";
import { Brand } from "@/shared/components/brand";
import "./entry.css";

const profiles = [
  { role: "citizen", title: "Cidadão", detail: "Agende, acompanhe e mantenha sua vacinação em dia." },
  { role: "professional", title: "Profissional de saúde", detail: "Consulte sua agenda e registre os atendimentos." },
  { role: "manager", title: "Gestor", detail: "Gerencie campanhas, unidades e resultados." },
] as const;

const destinations = {
  citizen: "/cidadao",
  professional: "/profissional",
  manager: "/gestor",
};

const steps = ["Escolha sua campanha", "Encontre a unidade ideal", "Reserve seu horário"];

function EntryHeader({ registration = false }: { registration?: boolean }) {
  return <header className="entry-header">
    <Brand compact />
    {!registration && <span className="entry-header-caption">Saúde pública, mais perto de você</span>}
    <Link className="button button-outline" to={registration ? "/" : "/cadastro-cidadao"}>
      {registration && <ArrowLeft size={16} aria-hidden="true" />}
      {registration ? "Voltar ao início" : "Cadastrar cidadão"}
    </Link>
  </header>;
}

export function Entry() {
  const { data, notice } = useSav();
  const [selecting, setSelecting] = useState(false);
  const [citizenId, setCitizenId] = useState("");
  const feedback = useFeedback();
  if (data.session) return <Navigate replace to={destinations[data.session.role]} />;

  const choose = (next: Session) =>
    feedback.run(() => updateData((snapshot) => selectSession(snapshot, next)), "");

  return <div className="entry">
    <EntryHeader />
    <main className="entry-main">
      <section className="entry-hero" aria-labelledby="entry-message">
        <p className="entry-kicker">Simples. Seguro. Para todos.</p>
        <h1 id="entry-message">Sua saúde<br />no melhor<br />horário.</h1>
        <p className="entry-description">Agende sua vacinação e cuide de quem você ama. Uma rede conectada para proteger a nossa comunidade.</p>
        <ol className="entry-steps">{steps.map((step, index) =>
          <li key={step}><span aria-hidden="true">0{index + 1}</span>{step}</li>)}</ol>
        <p className="entry-hero-footer">SAV <span aria-hidden="true">/</span> Cuidar começa com um gesto.</p>
      </section>
      <section className="entry-options" aria-labelledby="entry-title">
        <h2 id="entry-title">Bem-vindo ao SAV</h2>
        <p className="entry-subtitle">Sistema de Agendamento de Vacinação</p>
        <p className="entry-question">Como você deseja acessar?</p>
        <div className="profile-list">
          {profiles.map((profile, index) => <button type="button" key={profile.role}
            className={"profile-card profile-" + profile.role}
            aria-haspopup={profile.role === "citizen" ? "dialog" : undefined}
            disabled={feedback.busy} onClick={() => {
              if (profile.role === "citizen") setSelecting(true);
              else void choose({ role: profile.role });
            }}>
            <span className="profile-index" aria-hidden="true">0{index + 1}</span>
            <span className="profile-copy"><strong>{profile.title}</strong><span>{profile.detail}</span></span>
            <span className="profile-arrow" aria-hidden="true">↗</span>
          </button>)}
        </div>
        <div className="entry-demo">
          <p>Acesso demonstrativo • Sem login ou senha</p>
          <p>Dados fictícios. Não insira informações pessoais reais.</p>
          <span className="sr-only" role="status">{notice}</span>
          {notice && !notice.startsWith("Dados fictícios de demonstração") && <Feedback message={notice} />}
          {!selecting && <Feedback {...feedback} />}
        </div>
      </section>
    </main>
    {selecting && <Modal title="Selecionar cidadão" onClose={() => setSelecting(false)}>
      <form className="stack" onSubmit={(event) => {
        event.preventDefault();
        if (citizenId) void choose({ role: "citizen", citizenId });
      }}>
        <Field label="Cidadão"><select required value={citizenId} onChange={(event) => setCitizenId(event.target.value)}>
          <option value="">Selecione um cadastro</option>
          {data.citizens.map((citizen) => <option key={citizen.id} value={citizen.id}>{citizen.name}</option>)}
        </select></Field>
        <Feedback {...feedback} />
        <div className="actions">
          <Button type="submit" disabled={!citizenId || feedback.busy}>Continuar</Button>
          <Link className="button button-outline" to="/cadastro-cidadao">Cadastrar cidadão</Link>
        </div>
      </form>
    </Modal>}
  </div>;
}

const registrationInput = citizenInput.extend({
  email: z.email("Informe um e-mail válido.").trim(),
  municipality: z.string().trim().min(1, "Informe seu município."),
});
type Registration = z.infer<typeof registrationInput>;

export function CitizenRegistration() {
  const session = useSav((state) => state.data.session);
  const feedback = useFeedback();
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<Registration>({
    resolver: zodResolver(registrationInput),
    defaultValues: { name: "", cpf: "", birthDate: "", email: "", phone: "", municipality: "" },
  });
  const cpf = register("cpf");
  if (session) return <Navigate replace to={destinations[session.role]} />;

  return <div className="entry registration">
    <EntryHeader registration />
    <main className="registration-main">
      <section className="panel registration-panel" aria-labelledby="registration-title">
        <header className="registration-intro">
          <p>Primeiro acesso</p>
          <h1 id="registration-title">Vamos cuidar da sua saúde?</h1>
          <p>Preencha seus dados para reservar uma vacina. Sem criar senha.</p>
        </header>
        <form className="registration-form" noValidate onSubmit={handleSubmit(async (values) => {
          const id = newId();
          await feedback.run(() => updateData((snapshot) => {
            registerCitizen(snapshot, values, id);
            selectSession(snapshot, { role: "citizen", citizenId: id });
          }), "");
        })}>
          <Field label="Nome completo *" error={errors.name?.message}>
            <input required autoComplete="off" placeholder="Ana Paula Silva" aria-invalid={!!errors.name} {...register("name")} />
          </Field>
          <div className="registration-row">
            <Field label="CPF *" error={errors.cpf?.message}>
              <input {...cpf} required inputMode="numeric" autoComplete="off" placeholder="000.000.000-00" aria-invalid={!!errors.cpf}
                onChange={(event) => setValue("cpf", formatCpf(event.target.value), { shouldValidate: !!errors.cpf, shouldDirty: true })} />
            </Field>
            <Field label="Data de nascimento *" error={errors.birthDate?.message}>
              <input required type="date" max={today()} aria-invalid={!!errors.birthDate} {...register("birthDate")} />
            </Field>
          </div>
          <div className="registration-row">
            <Field label="E-mail *" error={errors.email?.message}>
              <input required type="email" autoComplete="off" placeholder="ana.silva@exemplo.com" aria-invalid={!!errors.email} {...register("email")} />
            </Field>
            <Field label="Celular (opcional)" error={errors.phone?.message}>
              <input type="tel" autoComplete="off" placeholder="(11) 99999-1234" {...register("phone")} />
            </Field>
          </div>
          <Field label="Município *" error={errors.municipality?.message}>
            <input required autoComplete="off" placeholder="São Paulo / SP" aria-invalid={!!errors.municipality} {...register("municipality")} />
          </Field>
          <p className="registration-disclaimer">Ao continuar, você concorda com o uso fictício dos dados nesta demonstração.</p>
          <Feedback {...feedback} />
          <Button type="submit" disabled={feedback.busy}>Cadastrar e continuar <ArrowRight size={16} aria-hidden="true" /></Button>
        </form>
      </section>
      <p className="registration-footer">Ambiente acadêmico • Dados fictícios • Nenhuma senha necessária</p>
    </main>
  </div>;
}
