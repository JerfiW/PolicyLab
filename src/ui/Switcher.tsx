import { useState, useRef, useEffect } from "react";
import {
  Network,
  Compass,
  LibraryBig,
  Share2,
  Grid2X2,
  Globe2,
  FlaskConical,
  Scale,
  ArrowUpRight,
  Search,
  FolderOpen,
  House,
  Calculator,
  Split,
  ScanSearch,
  Waypoints,
  Activity,
} from "lucide-react";
import { Modal } from "../interface";
import type { Route } from "../evidence/Research";
export type View = Route["view"];
type Entry = [View, string, typeof Compass, string, string];
export const work: Entry[] = [
  [
    "Policy Explorer",
    "Explore",
    Compass,
    "Find interventions and compare studies",
    "explorer",
  ],
  [
    "Evidence Register",
    "Register",
    LibraryBig,
    "Read findings and attach sources",
    "register",
  ],
  [
    "EvidenceGap",
    "Gaps",
    Grid2X2,
    "Map research coverage and review gaps",
    "gaps",
  ],
  [
    "Evidence Network",
    "Network",
    Share2,
    "Trace studies, citations and authors",
    "network",
  ],
  [
    "Country Observatory",
    "Atlas",
    Globe2,
    "Compare countries and indicators",
    "atlas",
  ],
  ["Canvas", "Canvas", Network, "Design a policy model", "canvas"],
  [
    "Scenario Laboratory",
    "Simulate",
    FlaskConical,
    "Test reforms against a baseline",
    "scenarios",
  ],
  [
    "Decision Lab",
    "Decide",
    Scale,
    "Rank alternatives under constraints",
    "decisions",
  ],
];
export function fromHash(): Route {
  const view = work.find((w) => "#" + w[4] === location.hash)?.[0];
  return { view: view ?? "Home" };
}
export function recentViews() {
  try {
    const data: unknown = JSON.parse(
      localStorage.getItem("policylab.recent.v1") || "[]",
    );
    return Array.isArray(data)
      ? (data.filter((v) => work.some((w) => w[0] === v)).slice(0, 3) as View[])
      : [];
  } catch {
    return [];
  }
}
export function Rail({ route, go }: { route: Route; go: (v: Route) => void }) {
  return (
    <nav className="workspaceNav" aria-label="Workspaces">
      {work.map(([view, title, Icon, help]) => (
        <button
          key={view}
          title={view + " • " + help}
          aria-label={view}
          aria-current={route.view === view ? "page" : undefined}
          onClick={() => go({ view })}
        >
          <Icon />
          {title}
        </button>
      ))}
    </nav>
  );
}
export function Switcher({
  go,
  close,
  projects,
  recent,
}: {
  go: (v: Route) => void;
  close: () => void;
  projects: () => void;
  recent: View[];
}) {
  const [q, set] = useState("");
  const query = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!matchMedia("(pointer:coarse)").matches) query.current?.focus();
  }, []);
  const items = work.map(([view, , Icon, help]) => ({
    name: view,
    Icon,
    help,
    run: () => go({ view }),
  }));
  const all = [
    ...items,
    ...(
      [
        [
          "Peer Finder",
          "Country Observatory",
          "Find similar economies",
          ScanSearch,
        ],
        [
          "Transferability",
          "Country Observatory",
          "Review a study in another context",
          Waypoints,
        ],
        [
          "Stress test",
          "Scenario Laboratory",
          "Inspect uncertainty and sensitivity",
          Activity,
        ],
        [
          "Budget",
          "Decision Lab",
          "Optimize a programme portfolio",
          Calculator,
        ],
        [
          "Policy Clash",
          "Decision Lab",
          "Inspect conflicts and dependencies",
          Split,
        ],
      ] as const
    ).map(([name, view, help, Icon]) => ({
      name: name === "Budget" ? "Budget optimizer" : name,
      help,
      Icon,
      run: () => go({ view, section: name }),
    })),
    {
      name: "Projects",
      help: "Create, duplicate or import JSON",
      Icon: FolderOpen,
      run: projects,
    },
    {
      name: "Home",
      help: "Browse example projects",
      Icon: House,
      run: () => go({ view: "Home" }),
    },
  ];
  const rows = all.filter((a) =>
    q
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .every((s) => (a.name + " " + a.help).toLowerCase().includes(s)),
  );
  return (
    <Modal title="Find a workspace" close={close}>
      <div
        className="finder"
        onKeyDown={(e) => {
          if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
            e.preventDefault();
            rows[0]?.run();
          }
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const list = Array.from(
              e.currentTarget.querySelectorAll<HTMLElement>("input,button"),
            );
            list[
              (list.indexOf(e.target as HTMLElement) +
                (e.key === "ArrowDown" ? 1 : -1) +
                list.length) %
                list.length
            ]?.focus();
          }
        }}
      >
        <label className="searchBox">
          <Search />
          <input
            name="tools"
            autoComplete="off"
            aria-label="Search tools"
            type="search"
            ref={query}
            placeholder="Try budget, studies or peer…"
            value={q}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        {!q && recent.length > 0 && (
          <div className="recents">
            <small>Recent</small>
            {recent.map((view) => (
              <button key={view} onClick={() => go({ view })}>
                {view}
              </button>
            ))}
          </div>
        )}
        {rows.length === 0 && (
          <p role="status">No matching tool. Try a different keyword.</p>
        )}
        {rows.map(({ name, Icon, help, run }) => (
          <button className="open" key={name} onClick={run}>
            <Icon />
            <span>
              {name}
              <small>{help}</small>
            </span>
            <ArrowUpRight />
          </button>
        ))}
      </div>
    </Modal>
  );
}
