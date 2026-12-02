import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { updateData, useSav } from "@/data/store";
import { formatCpf } from "@/domain/cpf";
import { today } from "@/domain/dates";
import { citizenProfileInput, type Citizen } from "@/domain/models";
import { updateCitizenProfile } from "@/domain/rules";
import { Feedback, Field, PageHeading } from "@/shared/components/common";
import { Button } from "@/shared/components/ui/button";
import { useFeedback } from "@/shared/hooks/use-feedback";
import "./profile.css";

type ProfileValues = z.infer<typeof citizenProfileInput>;

export function CitizenProfile() {
  const { data } = useSav();
  const session = data.session;
  const citizen = session?.role === "citizen"
    ? data.citizens.find((item) => item.id === session.citizenId)
    : undefined;

  return citizen ? <CitizenProfileForm key={citizen.id} citizen={citizen} /> : null;
}

function CitizenProfileForm({ citizen }: { citizen: Citizen }) {
  const feedback = useFeedback();
  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<ProfileValues>({
    resolver: zodResolver(citizenProfileInput),
    defaultValues: {
      name: citizen.name,
      cpf: formatCpf(citizen.cpf),
      birthDate: citizen.birthDate,
      email: citizen.email ?? "",
      phone: citizen.phone,
      municipality: citizen.municipality ?? "",
    },
  });
  const cpf = register("cpf");

  return <div className="citizen-profile">
    <div className="citizen-profile-heading">
      <p className="home-breadcrumb">SAV <span aria-hidden="true">/</span> Cidadão</p>
      <PageHeading title="Meu cadastro" description="Mantenha suas informações atualizadas para facilitar o atendimento." />
    </div>
    <form className="citizen-profile-form" noValidate onSubmit={handleSubmit(async (values) => {
      const saved = await feedback.run(
        () => updateData((snapshot) => updateCitizenProfile(snapshot, values, citizen.id)),
        "Dados atualizados com sucesso.",
      );
      if (saved) reset({ ...values, cpf: formatCpf(values.cpf) });
    })}>
      <section className="citizen-profile-panel panel" aria-labelledby="citizen-profile-title">
        <h2 id="citizen-profile-title">Dados pessoais</h2>
        <div className="citizen-profile-fields">
          <div className="citizen-profile-full">
            <Field label="Nome completo *" error={errors.name?.message}>
              <input required autoComplete="off" aria-invalid={!!errors.name} {...register("name")} />
            </Field>
          </div>
          <Field label="CPF *" error={errors.cpf?.message}>
            <input {...cpf} required inputMode="numeric" autoComplete="off" placeholder="000.000.000-00" aria-invalid={!!errors.cpf}
              onChange={(event) => setValue("cpf", formatCpf(event.target.value), { shouldValidate: !!errors.cpf, shouldDirty: true })} />
          </Field>
          <Field label="Data de nascimento *" error={errors.birthDate?.message}>
            <input required type="date" max={today()} aria-invalid={!!errors.birthDate} {...register("birthDate")} />
          </Field>
          <Field label="E-mail *" error={errors.email?.message}>
            <input required type="email" autoComplete="off" placeholder="ana.silva@exemplo.com" aria-invalid={!!errors.email} {...register("email")} />
          </Field>
          <Field label="Celular" error={errors.phone?.message}>
            <input type="tel" autoComplete="off" placeholder="(11) 99999-1234" aria-invalid={!!errors.phone} {...register("phone")} />
          </Field>
          <div className="citizen-profile-full">
            <Field label="Município *" error={errors.municipality?.message}>
              <input required autoComplete="off" placeholder="São Paulo / SP" aria-invalid={!!errors.municipality} {...register("municipality")} />
            </Field>
          </div>
        </div>
      </section>
      <Feedback {...feedback} />
      <footer className="citizen-profile-footer">
        <p>Seus dados são usados apenas nesta demonstração acadêmica.</p>
        <Button type="submit" disabled={feedback.busy}>{feedback.busy ? "Salvando..." : "Salvar alterações"}</Button>
      </footer>
    </form>
  </div>;
}
