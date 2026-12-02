import {
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  ClipboardList,
  House,
  LogOut,
  MapPin,
  Syringe,
  UserRound,
} from "lucide-react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { updateData, useSav } from "@/data/store";
import { selectSession } from "@/domain/rules";
import { dateLabel, today } from "@/domain/dates";
import type { Session } from "@/domain/models";
import { Brand } from "./brand";
import { Feedback } from "./common";
import { Button } from "./ui/button";
import { useFeedback } from "@/shared/hooks/use-feedback";
import { useEffect, useRef } from "react";

const navigation = {
  citizen: {
    label: "Cidadão",
    links: [
      ["/cidadao", "Início", House],
      ["/cidadao/campanhas", "Campanhas", Syringe],
      ["/cidadao/agendamentos", "Meus agendamentos", CalendarDays],
      ["/cidadao/cadastro", "Meu cadastro", UserRound],
    ],
  },
  professional: {
    label: "Profissional de saúde",
    links: [
      ["/profissional", "Visão geral", House],
      ["/profissional/agenda", "Agenda", ClipboardList],
    ],
  },
  manager: {
    label: "Gestor de saúde",
    links: [
      ["/gestor", "Visão geral", ChartNoAxesColumnIncreasing],
      ["/gestor/campanhas", "Campanhas", Syringe],
      ["/gestor/unidades", "Unidades", MapPin],
      ["/gestor/vagas", "Vagas", CalendarDays],
    ],
  },
} as const;

export function Layout({ role }: { role: Session["role"] }) {
  const { data, notice } = useSav();
  const feedback = useFeedback();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    main.current?.focus();
  }, [pathname]);
  if (data.session?.role !== role) return <Navigate replace to="/" />;
  const nav = navigation[role];
  const citizenId =
    data.session.role === "citizen" ? data.session.citizenId : undefined;
  const identity =
    data.citizens.find((citizen) => citizen.id === citizenId)?.name ??
    nav.label;
  return (
    <div className="shell">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        Pular para o conteúdo
      </a>
      <header className="shell-header">
        <Brand />
        <div className="shell-user">
          <strong>{identity}</strong>
          <span>{dateLabel(today())} · Brasília</span>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-label">{nav.label}</div>
        <nav aria-label="Menu do perfil">
          {nav.links.map(([to, label, Icon], index) => (
            <NavLink key={to} to={to} end={index === 0}>
              <Icon size={19} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <Button
          variant="outline"
          className="switch-profile"
          disabled={feedback.busy}
          onClick={() =>
            void feedback.run(
              () => updateData((snapshot) => selectSession(snapshot, null)),
              "",
            )
          }
        >
          <LogOut size={17} aria-hidden="true" />
          Trocar perfil
        </Button>
      </aside>
      <main ref={main} id="main-content" tabIndex={-1} className="workspace">
        <Feedback message={notice} />
        <Feedback {...feedback} />
        <Outlet />
      </main>
    </div>
  );
}
