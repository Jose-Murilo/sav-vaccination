import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Navigate } from "react-router-dom";
import { useSav, updateData, newId } from "@/data/store";
import { citizenInput, type Citizen, type Session } from "@/domain/models";
import { formatCpf } from "@/domain/cpf";
import { today } from "@/domain/dates";
import { registerCitizen, selectSession } from "@/domain/rules";
import { Field, Feedback, Modal } from "@/shared/components/common";
import { Button } from "@/shared/components/ui/button";
import { useFeedback } from "@/shared/hooks/use-feedback";
import { Brand } from "@/shared/components/brand";

const profiles = [
  {
    role: "citizen",
    title: "Cidadão",
    detail: "Consulte campanhas e acompanhe seus agendamentos.",
    className: "citizen",
  },
  {
    role: "professional",
    title: "Profissional de saúde",
    detail: "Consulte a agenda da unidade e registre atendimentos.",
    className: "professional",
  },
  {
    role: "manager",
    title: "Gestor de saúde",
    detail: "Organize campanhas, unidades, vagas e indicadores.",
    className: "manager",
  },
] as const;

export function Entry() {
  const { data, notice } = useSav();
  const [modal, setModal] = useState<"select" | "register" | null>(null);
  const [citizenId, setCitizenId] = useState("");
  const feedback = useFeedback();
  const session = data.session;
  const choose = (next: Session) =>
    feedback.run(
      () => updateData((snapshot) => selectSession(snapshot, next)),
      "",
    );

  if (session)
    return (
      <Navigate
        replace
        to={
          session.role === "citizen"
            ? "/cidadao"
            : session.role === "professional"
              ? "/profissional"
              : "/gestor"
        }
      />
    );

  return (
    <div className="entry">
      <header className="entry-header">
        <Brand />
        <Button variant="outline" onClick={() => setModal("register")}>
          Cadastrar cidadão
        </Button>
      </header>
      <main className="entry-main">
        <section className="entry-hero">
          <span className="hero-icon">
            <ShieldCheck size={27} aria-hidden="true" />
          </span>
          <h1>Agendamento de vacinação</h1>
          <p>
            Consulte campanhas, reserve horários e acompanhe os atendimentos em
            um só lugar.
          </p>
          <div className="demo-note">
            <strong>Ambiente de demonstração</strong>
            <span>
              Use somente dados fictícios. O acesso por perfil dispensa login e
              senha.
            </span>
          </div>
        </section>
        <section className="entry-options" aria-labelledby="entry-title">
          <div className="entry-intro">
            <h2 id="entry-title">Bem-vindo ao SAV</h2>
            <p>Escolha um perfil para acessar o sistema.</p>
          </div>
          <Feedback message={notice} />
          <Feedback {...feedback} />
          <div className="profile-list">
            {profiles.map((profile, index) => (
              <button
                key={profile.role}
                type="button"
                className={"profile-card " + profile.className}
                disabled={feedback.busy}
                onClick={() => {
                  if (profile.role === "citizen") setModal("select");
                  else void choose({ role: profile.role });
                }}
              >
                <span className="profile-index" aria-hidden="true">
                  0{index + 1}
                </span>
                <span className="profile-copy">
                  <strong>{profile.title}</strong>
                  <span>{profile.detail}</span>
                </span>
                <ArrowRight
                  className="profile-arrow"
                  size={21}
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </section>
      </main>
      {modal === "select" && (
        <Modal title="Selecionar cidadão" onClose={() => setModal(null)}>
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              if (citizenId) void choose({ role: "citizen", citizenId });
            }}
          >
            <Field label="Cidadão">
              <select
                value={citizenId}
                required
                onChange={(event) => setCitizenId(event.target.value)}
              >
                <option value="">Selecione um cadastro</option>
                {data.citizens.map((citizen) => (
                  <option key={citizen.id} value={citizen.id}>
                    {citizen.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="actions">
              <Button type="submit" disabled={!citizenId || feedback.busy}>
                Continuar
              </Button>
              <Button variant="outline" onClick={() => setModal("register")}>
                Cadastrar cidadão
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {modal === "register" && (
        <Modal title="Cadastrar cidadão" onClose={() => setModal(null)}>
          <CitizenForm
            onRegistered={(id) => {
              setCitizenId(id);
              setModal("select");
            }}
          />
        </Modal>
      )}
    </div>
  );
}

function CitizenForm({ onRegistered }: { onRegistered: (id: string) => void }) {
  const feedback = useFeedback();
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<Omit<Citizen, "id">>({
    resolver: zodResolver(citizenInput),
    defaultValues: { name: "", cpf: "", birthDate: "", phone: "" },
  });
  const cpf = register("cpf");
  return (
    <form
      className="stack"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        const id = newId();
        if (
          await feedback.run(
            () => updateData((data) => registerCitizen(data, values, id)),
            "Cadastro realizado.",
          )
        )
          onRegistered(id);
      })}
    >
      <p className="muted">
        Use um CPF de teste com dígitos verificadores válidos.
      </p>
      <Field label="Nome completo" error={errors.name?.message}>
        <input
          autoComplete="off"
          aria-invalid={!!errors.name}
          {...register("name")}
        />
      </Field>
      <Field label="CPF" error={errors.cpf?.message}>
        <input
          {...cpf}
          inputMode="numeric"
          autoComplete="off"
          placeholder="000.000.000-00"
          aria-invalid={!!errors.cpf}
          onChange={(event) =>
            setValue("cpf", formatCpf(event.target.value), {
              shouldValidate: !!errors.cpf,
            })
          }
        />
      </Field>
      <Field label="Data de nascimento" error={errors.birthDate?.message}>
        <input
          type="date"
          max={today()}
          aria-invalid={!!errors.birthDate}
          {...register("birthDate")}
        />
      </Field>
      <Field label="Telefone (opcional)" error={errors.phone?.message}>
        <input type="tel" autoComplete="off" {...register("phone")} />
      </Field>
      <Feedback {...feedback} />
      <Button type="submit" disabled={feedback.busy}>
        Salvar cadastro
      </Button>
    </form>
  );
}
