import type { LucideIcon } from 'lucide-react'
import './dashboard.css'

export type DashboardMetric = {
  label: string
  value: number
  hint: string
  icon: LucideIcon
  tone: 'blue' | 'green' | 'amber' | 'red'
}

export function DashboardMetrics({ values }: { values: DashboardMetric[] }) {
  return <dl className="dashboard-metrics">
    {values.map(({ label, value, hint, icon: Icon, tone }) => <div className={`dashboard-metric dashboard-tone-${tone}`} key={label}>
      <dt><span>{label}</span><span className="dashboard-icon"><Icon size={20} aria-hidden="true" /></span></dt>
      <dd><strong>{value}</strong><span>{hint}</span></dd>
    </div>)}
  </dl>
}
