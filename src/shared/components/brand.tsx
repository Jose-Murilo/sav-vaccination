import { Plus } from 'lucide-react'

export function Brand({ compact = false }: { compact?: boolean }) {
  return <div className={compact ? 'brand compact-brand' : 'brand'}>
    <span className="brand-mark"><Plus size={24} aria-hidden="true" /></span>
    <span><strong>SAV</strong><small>{compact ? 'VACINAÇÃO' : 'Sistema de Agendamento de Vacinação'}</small></span>
  </div>
}
