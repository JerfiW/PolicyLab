import {
  Rocket,
  ListChecks,
  Database,
  Package,
  Workflow,
  Target,
  Diamond,
  TriangleAlert,
  Users,
  Globe2,
  X,
} from "lucide-react";
import {
  useLayoutEffect,
  useRef,
  type ReactNode,
  type CSSProperties,
} from "react";
import type { Card, Link } from "./project";
export const icons = {
  Intervention: Rocket,
  Activity: ListChecks,
  Input: Database,
  Output: Package,
  Outcome: Target,
  Mechanism: Workflow,
  Assumption: Diamond,
  Risk: TriangleAlert,
  Stakeholder: Users,
  Context: Globe2,
};
export const colors = {
  Intervention: "#087d74",
  Activity: "#2569bc",
  Input: "#60708d",
  Output: "#2869d1",
  Mechanism: "#8050bd",
  Outcome: "#268348",
  Assumption: "#b67409",
  Risk: "#c94a43",
  Stakeholder: "#b34182",
  Context: "#33758a",
};
export const tint = (kind: Card["kind"]) =>
  ({ "--ink": colors[kind] }) as CSSProperties;
export const signs: Record<Link["relation"], string> = {
  Positive: "+",
  Negative: "−",
  Enables: "E",
  Requires: "R",
  Related: "~",
};
export function SymbolIcon({ kind }: { kind: Card["kind"] }) {
  const Icon = icons[kind];
  return (
    <span className="symbol" style={tint(kind)}>
      <Icon size={17} />
    </span>
  );
}
export function Tool({
  name,
  action,
  children,
  active = false,
  disabled = false,
}: {
  name: string;
  action: () => void;
  children: ReactNode;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={"tool " + (active ? "active" : "")}
      title={name}
      aria-label={name}
      onClick={action}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current!;
    const trigger = document.activeElement;
    d.showModal();
    return () => {
      d.close();
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (
          e.key === "Escape" &&
          !e.defaultPrevented &&
          !e.nativeEvent.isComposing
        ) {
          e.preventDefault();
          e.stopPropagation();
          close();
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section>
        <header>
          <h2>{title}</h2>
          <Tool name="Close dialog" action={close}>
            <X />
          </Tool>
        </header>
        {children}
      </section>
    </dialog>
  );
}
export function Logo() {
  return (
    <div className="brand">
      <svg
        width="33"
        height="34"
        viewBox="0 0 34 34"
        fill="none"
        aria-hidden="true"
      >
        <path
          fill="#ffda26"
          d="M2 3h17a12 12 0 1 1 0 24h-3v-7h3a5 5 0 0 0 0-10H2ZM2 13h11v7H2Zm0 10h11v8H2Z"
        />
      </svg>
      <span translate="no">PolicyLab</span>
    </div>
  );
}
