import { useEffect, useId, useRef, type ReactNode } from 'react';

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="sd-empty"><strong>{title}</strong>{children && <p>{children}</p>}</div>;
}
export function Tabs({ values, active, set }: { values: string[]; active: string; set: (s: string) => void }) {
  return <div className="sd-tabs">{values.map(value => <button key={value} aria-pressed={active === value} onClick={() => set(value)}>{value}</button>)}</div>;
}
export function Dialog({ title, close, children, className = '', toolbar }: { title: string; close: () => void; children: ReactNode; className?: string; toolbar?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog?.showModal();
    return () => { dialog?.close(); trigger?.focus(); };
  }, []);
  return <dialog aria-labelledby={headingId} className={'sd-dialog ' + className} ref={ref} onCancel={close} onClick={e => { if (e.target === e.currentTarget) {
    const box = e.currentTarget.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) close();
  } }}><div className="sd-heading"><h2 id={headingId}>{title}</h2>{toolbar}<button aria-label="Close" onClick={close}>×</button></div>{children}</dialog>;
}
