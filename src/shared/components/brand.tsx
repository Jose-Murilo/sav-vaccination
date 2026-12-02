import { Plus } from "lucide-react";

export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Plus size={24} aria-hidden="true" />
      </span>
      <span>
        <strong>SAV</strong>
        <small>Sistema de Agendamento de Vacinação</small>
      </span>
    </div>
  );
}
