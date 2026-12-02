import type { ReactNode } from "react";
import { CircleAlert, ClipboardList, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "./ui/button";

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </header>
  );
}

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

export function Feedback({
  message,
  error = false,
}: {
  message: string;
  error?: boolean;
}) {
  return message ? (
    <div
      className={error ? "feedback is-error" : "feedback"}
      role={error ? "alert" : "status"}
    >
      <CircleAlert size={19} aria-hidden="true" />
      <span>{message}</span>
    </div>
  ) : null;
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <ClipboardList size={26} aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}

export function Badge({
  tone,
  children,
}: {
  tone: string;
  children: ReactNode;
}) {
  return <span className={"badge tone-" + tone}>{children}</span>;
}

export function Metrics({
  values,
}: {
  values: { label: string; value: number | string }[];
}) {
  return (
    <dl className="metrics">
      {values.map(({ label, value }) => (
        <div className="panel metric" key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="modal-heading">
        <h2 id="modal-title">{title}</h2>
        <Button variant="outline" aria-label="Fechar" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </Button>
      </div>
      {children}
    </dialog>
  );
}
