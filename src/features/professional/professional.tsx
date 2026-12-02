import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, ClipboardList } from 'lucide-react'
import { updateData, useSav } from '@/data/store'
import { formatCpf } from '@/domain/cpf'
import { dateLabel, today } from '@/domain/dates'
import type { Appointment, Data } from '@/domain/models'
import { recordAttendance, statusLabels } from '@/domain/rules'
import { Badge, Empty, Feedback, Field, Metrics, Modal, PageHeading } from '@/shared/components/common'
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
  return <>
    <PageHeading title="Visão geral" description={`Resumo da agenda de ${dateLabel(date)}, no horário de Brasília.`} />
    <div className="panel filters"><UnitSelect data={data} unitId={unitId} onChange={setUnitId} /></div>
    <Metrics values={[
      { label: 'Agendados', value: count('scheduled') }, { label: 'Compareceram', value: count('attended') },
      { label: 'Faltaram', value: count('missed') }, { label: 'Cancelados', value: count('cancelled') },
    ]} />
    <section className="panel home-appointments"><ClipboardList size={25} aria-hidden="true" /><div><h2>Agenda de vacinação</h2><p>{rows.length ? 'Consulte a lista e registre o resultado dos atendimentos.' : 'Nenhum atendimento para esta unidade hoje.'}</p></div>
      <Link to={'/profissional/agenda?' + new URLSearchParams({ unidade: unitId, data: date })} className="button button-outline">Abrir agenda <ArrowRight size={16} aria-hidden="true" /></Link>
    </section>
  </>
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
