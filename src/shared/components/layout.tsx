import {
  CalendarDays, CalendarPlus, ChartNoAxesColumnIncreasing, ClipboardList, House,
  LogOut, MapPin, Syringe, UserRound,
} from 'lucide-react'
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { updateData, useSav } from '@/data/store'
import { selectSession } from '@/domain/rules'
import { longDateLabel, today } from '@/domain/dates'
import type { Session } from '@/domain/models'
import { Brand } from './brand'
import { Feedback } from './common'
import { Button } from './ui/button'
import { useFeedback } from '@/shared/hooks/use-feedback'
import { useEffect, useRef } from 'react'

const navigation = {
  citizen: {
    label: 'Cidadão', area: 'Espaço do cidadão',
    links: [
      ['/cidadao', 'Início', House],
      ['/cidadao/campanhas', 'Campanhas', Syringe],
      ['/cidadao/agendar', 'Agendar vacinação', CalendarPlus],
      ['/cidadao/agendamentos', 'Meus agendamentos', CalendarDays],
      ['/cidadao/cadastro', 'Cadastro', UserRound],
    ],
  },
  professional: {
    label: 'Profissional de saúde', area: 'Área do profissional',
    links: [
      ['/profissional', 'Visão geral', House],
      ['/profissional/agenda', 'Agenda', ClipboardList],
    ],
  },
  manager: {
    label: 'Gestor de saúde', area: 'Área do gestor',
    links: [
      ['/gestor', 'Visão geral', House],
      ['/gestor/campanhas', 'Campanhas', Syringe],
      ['/gestor/unidades', 'Unidades', MapPin],
      ['/gestor/vagas', 'Configurar vagas', CalendarDays],
      ['/gestor/indicadores', 'Indicadores', ChartNoAxesColumnIncreasing],
    ],
  },
} as const

export function Layout({ role }: { role: Session['role'] }) {
  const { data } = useSav()
  const feedback = useFeedback()
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  useEffect(() => { main.current?.focus() }, [pathname])
  if (data.session?.role !== role) return <Navigate replace to="/" />

  const nav = navigation[role]
  const citizenId = data.session.role === 'citizen' ? data.session.citizenId : undefined
  const identity = data.citizens.find((citizen) => citizen.id === citizenId)?.name
    ?? (role === 'professional' ? 'Camila Oliveira' : 'Mariana Costa')
  const switchProfile = () => void feedback.run(() => updateData((snapshot) => selectSession(snapshot, null)), '')

  return <div className="shell flex">
    <a className="skip-link" href="#main-content" onClick={(event) => { event.preventDefault(); main.current?.focus() }}>Pular para o conteúdo</a>
    <aside className="sidebar w-64 shrink-0">
      <div className="sidebar-brand"><Brand compact /></div>
      <div className="sidebar-label">{nav.area}</div>
      <nav aria-label="Menu do perfil">{nav.links.map(([to, label, Icon], index) =>
        <NavLink key={to} to={to} end={index === 0}>
          <Icon size={20} aria-hidden="true" /><span>{label}</span>
        </NavLink>
      )}</nav>
      <div className="sidebar-footer">
        {role === 'citizen' && <div className="sidebar-note"><strong>Cuidar é um ato coletivo.</strong><p>Vacinas em dia. Mais proteção para todos.</p></div>}
        <Button variant="outline" className="switch-profile" disabled={feedback.busy} onClick={switchProfile}><LogOut size={20} aria-hidden="true" />Trocar perfil</Button>
      </div>
    </aside>
    <div className="shell-body min-w-0 flex-1">
      <header className="shell-header">
      <span className="shell-title">Sistema de Agendamento de Vacinação</span>
      <div className="shell-account">
        <time className="shell-date" dateTime={today()}>{longDateLabel(today())}</time>
        <div className="shell-user"><strong>{identity}</strong><span>{nav.label}</span></div>
      </div>
      </header>
      <main ref={main} id="main-content" tabIndex={-1} className="workspace">
      <Feedback {...feedback} />
      <Outlet />
      </main>
    </div>
  </div>
}
