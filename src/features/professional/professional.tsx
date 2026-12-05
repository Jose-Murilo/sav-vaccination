import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, CalendarCheck, CircleCheck, CircleX, ClipboardList, UserRoundX } from 'lucide-react'
import { updateData, useSav } from '@/data/store'
import { formatCpf } from '@/domain/cpf'
import { dateLabel, today } from '@/domain/dates'
import type { Appointment, Data } from '@/domain/models'
import { recordAttendance, statusLabels } from '@/domain/rules'
import { Badge, Empty, Feedback, Field, Modal, PageHeading } from '@/shared/components/common'
import { DashboardMetrics } from '@/shared/components/dashboard'
import { Button } from '@/shared/components/ui/button'
import { useFeedback } from '@/shared/hooks/use-feedback'

function dailyAgenda(data: Data, unitId: string, date: string) {
  const slots = new Map(data.slots.filter((item) => item.unitId === unitId && item.date === date).map((item) => [item.id, item]))
  return data.appointments.flatMap((appointment) => {
    const slot = slots.get(appointment.slotId)
    if (!slot) return []
    const citizen = data.citizens.find((item) => item.id === appointment.citizenId)!
    const campaign = data.campaigns.find((item) => item.id === slot.campaignId)!
    return [{ appointment, slot, citizen, campaign }]
  }).sort((a, b) => a.slot.time.localeCompare(b.slot.time) || a.citizen.name.localeCompare(b.citizen.name, 'pt-BR'))
}

export function ProfessionalDashboard() {
  const { data } = useSav()
  const [unitId, setUnitId] = useState(data.units[0]?.id ?? '')
  const date = today()
  const rows = dailyAgenda(data, unitId, date)
  const count = (status: Appointment['status']) => rows.filter(({ appointment }) => appointment.status === status).length
  const pending = rows.filter(({ appointment }) => appointment.status === 'scheduled')
  const unit = data.units.find((item) => item.id === unitId)
  const agendaPath = '/profissional/agenda?' + new URLSearchParams({ unidade: unitId, data: date })
  return <div className="role-dashboard">
    <p className="home-breadcrumb">SAV <span aria-hidden="true">/</span> Profissional</p>
    <div className="home-heading"><PageHeading title="Visão geral" description={`Resumo da agenda de ${dateLabel(date)}, no horário de Brasília.`}
      action={<Link to={agendaPath} className="button button-primary"><ClipboardList size={17} aria-hidden="true" /> Abrir agenda</Link>} /></div>
    <div className="panel dashboard-filter"><UnitSelect data={data} unitId={unitId} onChange={setUnitId} /><p>Os dados abaixo correspondem à unidade selecionada e à agenda de hoje.</p></div>
    <section className="dashboard-hero" aria-labelledby="professional-hero-title">
      <div><p className="next-appointment-label">Agenda de hoje</p><h2 id="professional-hero-title">{unit?.name ?? 'Nenhuma unidade cadastrada'}</h2>
        <p>{pending.length ? `${pending.length} ${pending.length === 1 ? 'atendimento pendente' : 'atendimentos pendentes'} de registro.` : 'Nenhum atendimento pendente de registro para hoje.'}</p></div>
      <Link to={agendaPath} className="button button-light">Consultar agenda <ArrowRight size={16} aria-hidden="true" /></Link>
    </section>
    <DashboardMetrics values={[
      { label: 'Agendados', value: count('scheduled'), hint: 'Aguardando atendimento', icon: CalendarCheck, tone: 'blue' },
      { label: 'Compareceram', value: count('attended'), hint: 'Presenças registradas', icon: CircleCheck, tone: 'green' },
      { label: 'Faltaram', value: count('missed'), hint: 'Ausências registradas', icon: UserRoundX, tone: 'amber' },
      { label: 'Cancelados', value: count('cancelled'), hint: 'Agendamentos cancelados', icon: CircleX, tone: 'red' },
    ]} />
    <section className="dashboard-section" aria-labelledby="pending-agenda-title">
      <div className="card-top"><h2 id="pending-agenda-title">Atendimentos pendentes</h2><Link to={agendaPath} className="text-action">Ver agenda <ArrowRight size={15} aria-hidden="true" /></Link></div>
      {pending.length ? <><p>Até cinco agendamentos aguardando registro, em ordem de horário.</p><ul className="dashboard-agenda">{pending.slice(0, 5).map(({ appointment, citizen, campaign, slot }) => <li key={appointment.id}>
        <time dateTime={`${slot.date}T${slot.time}`}>{slot.time}</time><div><strong>{citizen.name}</strong><p>{campaign.name}</p></div><Badge tone={appointment.status}>{statusLabels[appointment.status]}</Badge>
      </li>)}</ul></> : <Empty>Nenhum agendamento pendente para esta unidade hoje.</Empty>}
    </section>
  </div>
}

function UnitSelect({ data, unitId, onChange }: { data: Data; unitId: string; onChange: (id: string) => void }) {
  return <Field label="Unidade de saúde"><select value={unitId} onChange={(event) => onChange(event.target.value)}>
    {data.units.length === 0 && <option value="">Nenhuma unidade cadastrada</option>}
    {data.units.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
  </select></Field>
}

function normalize(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

export function ProfessionalAgenda() {
  const { data } = useSav()
  const [params] = useSearchParams()
  const requestedUnit = params.get('unidade')
  const [unitId, setUnitId] = useState(data.units.some((item) => item.id === requestedUnit) ? requestedUnit! : data.units[0]?.id ?? '')
  const [date, setDate] = useState(params.get('data') ?? today())
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const [confirmation, setConfirmation] = useState<{ id: string; name: string; status: 'attended' | 'missed' }>()
  const feedback = useFeedback()
  const matches = dailyAgenda(data, unitId, date).filter(({ citizen }) => {
    const search = query.trim()
    return normalize(citizen.name).includes(normalize(search)) || (/^[\d.-]+$/.test(search) && citizen.cpf.includes(search.replace(/\D/g, '')) && /\d/.test(search))
  })
  return <>
    <PageHeading title="Agenda de vacinação" description="Consulte os horários da unidade e registre comparecimento ou falta." />
    <Feedback message={message} />
    <div className="panel filters">
      <UnitSelect data={data} unitId={unitId} onChange={setUnitId} />
      <Field label="Data da agenda"><input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></Field>
      <Field label="Buscar por nome ou CPF"><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></Field>
    </div>
    {matches.length ? <div className="panel table-wrap"><table className="data-table">
      <caption className="sr-only">Atendimentos em ordem de horário</caption>
      <thead><tr><th scope="col">Horário</th><th scope="col">Cidadão</th><th scope="col">Campanha</th><th scope="col">Situação</th><th scope="col">Atendimento</th></tr></thead>
      <tbody>{matches.map(({ appointment, slot, citizen, campaign }) => <tr key={appointment.id}>
        <td data-label="Horário"><strong>{slot.time}</strong></td>
        <td data-label="Cidadão"><strong>{citizen.name}</strong><small>{formatCpf(citizen.cpf)}</small></td>
        <td data-label="Campanha">{campaign.name}</td>
        <td data-label="Situação"><Badge tone={appointment.status}>{statusLabels[appointment.status]}</Badge></td>
        <td data-label="Atendimento">{appointment.status === 'scheduled' ? <div className="actions">
          <Button variant="outline" onClick={() => setConfirmation({ id: appointment.id, name: citizen.name, status: 'attended' })}>Compareceu</Button>
          <Button variant="outline" onClick={() => setConfirmation({ id: appointment.id, name: citizen.name, status: 'missed' })}>Faltou</Button>
        </div> : 'Finalizado'}</td>
      </tr>)}</tbody>
    </table></div> : <Empty>Nenhum agendamento encontrado para esta unidade, data e busca.</Empty>}
    {confirmation && <Modal title={confirmation.status === 'attended' ? 'Registrar comparecimento?' : 'Registrar falta?'} onClose={() => setConfirmation(undefined)}>
      <p>Confirme o registro de <strong>{confirmation.name}</strong>. Essa decisão é definitiva.</p>
      <Feedback {...feedback} />
      <div className="actions">
        <Button disabled={feedback.busy} onClick={async () => {
          if (await feedback.run(() => updateData((snapshot) => recordAttendance(snapshot, confirmation.id, confirmation.status)), '')) {
            setMessage(confirmation.status === 'attended' ? 'Comparecimento registrado.' : 'Falta registrada.')
            setConfirmation(undefined)
          }
        }}>Confirmar registro</Button>
        <Button variant="outline" onClick={() => setConfirmation(undefined)}>Voltar</Button>
      </div>
    </Modal>}
  </>
}
