import { lazy, Suspense } from "react";
import type { Route } from "./evidence/Research";
import { Search, FolderOpen } from "lucide-react";
import { Rail, Switcher, fromHash, recentViews, work } from "./ui/Switcher";
const Trial = lazy(() => import("./ui/Trial"));
const Cover = lazy(() => import("./ui/Cover"));
import "./evidence/research.css";
const DecisionLab = lazy(() => import("./decision/DecisionLab"));
const Laboratory = lazy(() => import("./scenario/Laboratory"));
const Research = lazy(() => import("./evidence/Research"));
import { createRoot } from "react-dom/client";
import { useEffect, useState, useMemo, useRef } from "react";
import { ReactFlowProvider, useReactFlow } from "@xyflow/react";
import {
  ChevronDown,
  CheckCheck,
  Sun,
  Moon,
  Download,
  FileJson,
  Image,
  Keyboard,
  PanelLeftClose,
  Plus,
  Boxes,
  ListTree,
  FlaskConical,
  X,
  ArrowRight,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@xyflow/react/dist/style.css";
import "./styles.css";
import "./ui/system.css";
import { type Project, type Card, types, uid, remove, card } from "./project";
import { type Library, restore, save, Conflict } from "./storage";
import { start, step, change } from "./history";
import { vacant, width, height, framing } from "./layout";
import { Inspector } from "./Inspector";
import { Board } from "./Board";
import { Projects } from "./Projects";
import { Modal, Logo, Tool, SymbolIcon } from "./interface";
import { download } from "./export";
const small = () => matchMedia("(max-width: 960px)").matches;
const narrow = () => matchMedia("(max-width: 720px)").matches;
function App({ initial }: { initial: Library }) {
  const [route, navigate] = useState<Route>(fromHash);
  const home = route.view === "Home";
  const [recent, remember] = useState(recentViews);
  function go(r: Route) {
    const hash = "#" + (work.find((w) => w[0] === r.view)?.[4] ?? "home");
    if (location.hash !== hash) window.history.pushState(null, "", hash);
    navigate(r);
    show("");
  }
  useEffect(() => {
    const sync = () => {
      navigate(fromHash());
      show("");
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    document
      .querySelector(".workspaceNav [aria-current]")
      ?.scrollIntoView({ inline: "nearest", block: "nearest" });
    document.title =
      route.view === "Home"
        ? "PolicyLab · Public policy workbench"
        : route.view + " · PolicyLab";
    if (route.view !== "Home")
      remember((old) =>
        [route.view, ...old.filter((v) => v !== route.view)].slice(0, 3),
      );
  }, [route.view]);
  useEffect(() => {
    try {
      localStorage.setItem("policylab.recent.v1", JSON.stringify(recent));
    } catch {
      /* optional */
    }
  }, [recent]);
  const [openEvidence, showEvidence] = useState(false);
  const canvas = route.view === "Canvas";
  const [mobile, setMobile] = useState(narrow);
  useEffect(() => {
    const resize = () => {
      setMobile(narrow());
      if (small()) toggle(false);
    };
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  const [base, setBase] = useState(initial);
  const [h, history] = useState(() =>
    start(initial.projects.find((p) => p.id === initial.active)!),
  );
  const p = h.present;
  const library = useMemo(
    () => ({
      ...base,
      projects: base.projects.map((t) => (t.id === p.id ? p : t)),
    }),
    [base, p],
  );
  const [saved, state] = useState("Saving…");
  const [dark, theme] = useState(
    () => localStorage.getItem("policylab-theme") === "dark",
  );
  useEffect(() => {
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  }, [dark]);
  const [panel, toggle] = useState(!small()),
    [outline, list] = useState(false);
  const [ids, pick] = useState<string[]>(() =>
    p.nodes.length && !narrow() ? [p.nodes[0].id] : [],
  );
  const [dialog, show] = useState(""),
    [error, warn] = useState("");
  const flow = useReactFlow();
  const batch = useRef(0);
  const item =
    ids.length === 1
      ? [...p.nodes, ...p.edges].find((n) => n.id === ids[0])
      : undefined;
  useEffect(() => {
    let stale = false;
    state("Saving…");
    save(library)
      .then(() => {
        if (!stale) state("Saved locally");
      })
      .catch((e) => {
        if (!stale)
          state(
            e instanceof Conflict
              ? "Save failed · Another tab changed the library. Export JSON, then reload."
              : "Save failed · Export JSON",
          );
      });
    return () => {
      stale = true;
    };
  }, [library]);
  function select(next: string[]) {
    showEvidence(false);
    pick(next);
    if (small()) toggle(false);
  }
  function edit(project: Project, key?: string) {
    try {
      history(change(h, project, key ? key + "-" + batch.current : undefined));
    } catch {
      warn("Change blocked. Check project limits, URLs and linked records.");
    }
  }
  function switchTo(next: Library, destination: Route = { view: "Canvas" }) {
    go(destination);
    setBase(next);
    const current = next.projects.find((t) => t.id === next.active)!;
    if (current !== p) {
      history(start(current));
      select(current.nodes.length && !narrow() ? [current.nodes[0].id] : []);
    }
    show("");
  }
  function focus(n: Card) {
    if (mobile) return;
    void flow.setCenter(n.x + width / 2, n.y + height / 2, {
      zoom: 1,
      duration: 0,
    });
  }
  function add(kind: Card["kind"], clone?: Card) {
    const rect = document.querySelector("main")!.getBoundingClientRect();
    const pt = flow.screenToFlowPosition({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
    const center = mobile ? { x: pt.y, y: pt.x } : pt;
    const anchor = item && "kind" in item ? item : p.nodes.at(-1);
    const pos = vacant(
      p.nodes,
      clone?.x ?? (anchor ? anchor.x + 302 : center.x - width / 2),
      clone ? clone.y + height + 74 : (anchor?.y ?? center.y - height / 2),
    );
    const n = card(kind, pos.x, pos.y);
    if (clone) {
      n.label = (clone.label + " copy").slice(0, 100);
      n.description = clone.description;
    }
    edit({ ...p, nodes: [...p.nodes, n] });
    select([n.id]);
    setTimeout(() => {
      if (!p.nodes.length || narrow()) focus(n);
      else void flow.fitView(framing);
    }, 60);
  }
  function erase() {
    if (ids.length) {
      edit(remove(p, ids));
      select([]);
    }
  }
  function group() {
    if (
      ids.length < 2 ||
      !ids.every((id) => p.nodes.some((n) => n.id === id && !n.group))
    )
      return;
    const g = { id: uid(), title: "Group " + (p.groups.length + 1) };
    edit({
      ...p,
      groups: [...p.groups, g],
      nodes: p.nodes.map((n) =>
        ids.includes(n.id) ? { ...n, group: g.id } : n,
      ),
    });
    select([ids[0]]);
  }
  function undo(forward = false) {
    history(step(h, forward));
  }
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        show("tools");
        return;
      }
      if (e.target === document.body) shortcuts(e);
    }
    document.addEventListener("keydown", handle);
    return () => document.removeEventListener("keydown", handle);
  });
  function shortcuts(e: React.KeyboardEvent | KeyboardEvent) {
    if (
      !canvas ||
      dialog ||
      document.querySelector("dialog[open]") ||
      (e.target as Element).closest("input,textarea,select")
    )
      return;
    const key = e.key.toLowerCase(),
      ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && ["z", "y", "g", "s"].includes(key)) {
      e.preventDefault();
      if (key === "g") group();
      else if (key === "s") download(p);
      else undo(key === "y" || e.shiftKey);
    } else if (key === "delete" || key === "backspace") {
      e.preventDefault();
      erase();
    } else if (key === "escape") {
      select([]);
      if (small()) toggle(false);
    } else if (key === "?") show("help");
    else if (key === "enter" || key === " ") {
      const el = (e.target as Element).closest(
        ".react-flow__node,.react-flow__edge",
      );
      if (el) {
        e.preventDefault();
        select([el.getAttribute("data-id")!]);
      }
    }
  }
  return (
    <div
      className={"app " + (home ? "atHome " : "") + (dark ? "night" : "")}
      onKeyDown={shortcuts}
      onBlur={() => batch.current++}
      tabIndex={-1}
    >
      <a
        className="skip"
        tabIndex={0}
        href="#content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("content")?.focus();
        }}
      >
        Skip to workspace
      </a>
      <header className="top">
        <a href="#home" aria-label="PolicyLab home" className="logolink">
          <Logo />
        </a>
        {home ? (
          <>
            <button className="homeProjects" onClick={() => show("projects")}>
              <FolderOpen />
              Projects
            </button>
            <a className="homeLink" href="#canvas">
              Canvas
            </a>
            <a className="homeLink" href="#decisions">
              Compare options
            </a>
            <div className="space" />
          </>
        ) : (
          <>
            <i />
            <button
              className="project"
              onClick={() => show("projects")}
              title="Manage projects"
              aria-label={"Manage projects · " + p.name}
            >
              <span>{p.name}</span>
              <ChevronDown />
            </button>
            {p.illustrative && (
              <span
                className="sample"
                title="Illustrative only. No validated findings."
              >
                <FlaskConical />
                Illustrative
              </span>
            )}
            <div className="space" />
            <span
              className={"saved " + (saved.includes("failed") ? "failure" : "")}
              role="status"
            >
              {saved.includes("failed") ? null : <CheckCheck />}
              {saved}
            </span>
          </>
        )}
        <button
          className="quick"
          aria-label="Find a workspace"
          title="Find a workspace (Ctrl or Command + K)"
          onClick={() => show("tools")}
        >
          <Search />
          <span>Find a tool</span>
          <kbd>Ctrl K</kbd>
        </button>
        <Tool
          name={dark ? "Light theme" : "Dark theme"}
          action={() => {
            theme(!dark);
            localStorage.setItem("policylab-theme", dark ? "light" : "dark");
          }}
        >
          {dark ? <Sun /> : <Moon />}
        </Tool>
        {!home && (
          <button
            className="primary export"
            onClick={() => show("export")}
            aria-label="Export"
          >
            <Download />
            <span>Export</span>
            <ChevronDown />
          </button>
        )}
      </header>
      {saved.includes("failed") && (
        <div className="saveAlert" role="alert">
          <button onClick={() => show("export")}>{saved}</button>
        </div>
      )}
      {!home && <Rail route={route} go={go} />}
      <div className="stage" id="content" tabIndex={-1}>
        {home ? (
          <Suspense fallback={<p role="status">Opening PolicyLab…</p>}>
            <Cover
              trial={() => show("trial")}
              active={p}
              recent={recent}
              projects={() => show("projects")}
              create={() => show("new")}
              go={go}
              example={(sample) =>
                switchTo({
                  ...library,
                  projects: [...library.projects, sample],
                  active: sample.id,
                })
              }
            />
          </Suspense>
        ) : (
          <>
            <div
              className="workspace"
              inert={!canvas}
              style={{ visibility: canvas ? "visible" : "hidden" }}
            >
              {panel && (
                <>
                  <button
                    aria-label="Dismiss library"
                    className="veil"
                    onClick={() => toggle(false)}
                  />
                  <aside className="library">
                    <header>
                      <h2>
                        {outline ? <ListTree /> : <Boxes />}
                        {outline ? "Model outline" : "Node library"}
                      </h2>
                      <Tool
                        name="Collapse library"
                        action={() => toggle(false)}
                      >
                        <PanelLeftClose />
                      </Tool>
                    </header>
                    <div className="scroll">
                      {outline ? (
                        <>
                          <p>Choose an item to inspect it.</p>
                          {p.nodes.map((n) => (
                            <button
                              key={n.id}
                              className="entry"
                              onClick={() => {
                                select([n.id]);
                                focus(n);
                              }}
                            >
                              <SymbolIcon kind={n.kind} />
                              {n.label || n.kind}
                            </button>
                          ))}
                          <h4>Relationships</h4>
                          {p.edges.map((e) => (
                            <button
                              key={e.id}
                              className="entry"
                              onClick={() => select([e.id])}
                            >
                              {p.nodes.find((n) => n.id === e.from)?.label}
                              <ArrowRight />
                              {p.nodes.find((n) => n.id === e.to)?.label}
                            </button>
                          ))}
                        </>
                      ) : (
                        <>
                          <p>Drag or click to add</p>
                          {types.map((kind, index) => (
                            <div key={kind}>
                              {index === 0 && <h4>Policy pathway</h4>}
                              {index === 6 && <h4>Context &amp; risks</h4>}
                              <button
                                className="entry"
                                draggable
                                onDragStart={(e) => {
                                  e.dataTransfer.setData("text/plain", kind);
                                  e.dataTransfer.effectAllowed = "copy";
                                }}
                                onClick={() => add(kind)}
                              >
                                <SymbolIcon kind={kind} />
                                {kind}
                                <Plus className="add" />
                              </button>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                    <div className="bottom">
                      <button onClick={() => list(!outline)}>
                        {outline ? <Boxes /> : <ListTree />}
                        {outline ? "Node library" : "Model outline"}
                      </button>
                      <button onClick={() => show("help")}>
                        <Keyboard />
                        Shortcuts &amp; help
                      </button>
                    </div>
                  </aside>
                </>
              )}
              <Board
                key={p.id + mobile}
                mobile={mobile}
                p={p}
                ids={ids}
                select={select}
                edit={edit}
                library={panel}
                toggle={() => {
                  if (narrow()) pick([]);
                  toggle(true);
                }}
                back={() => undo()}
                next={() => undo(true)}
                canBack={!!h.past.length}
                canNext={!!h.future.length}
                group={group}
                dark={dark}
                inspecting={!!item}
              />
              {item && (
                <Inspector
                  key={item.id + openEvidence}
                  startEvidence={openEvidence}
                  browse={(id) => go({ view: "Evidence Register", id })}
                  mapping={() => go({ view: "EvidenceGap", selection: true })}
                  item={item}
                  p={p}
                  edit={edit}
                  close={() => select([])}
                  duplicate={() => {
                    if ("kind" in item) add(item.kind, item);
                  }}
                  erase={erase}
                  choose={(id) => select([id])}
                />
              )}
            </div>
            {!canvas && (
              <Suspense fallback={<p role="status">Opening {route.view}…</p>}>
                {route.view === "Decision Lab" ? (
                  <DecisionLab
                    key={p.id + route.section}
                    section={route.section}
                    p={p}
                    edit={edit}
                  />
                ) : route.view === "Scenario Laboratory" ? (
                  <Laboratory
                    key={p.id + route.section}
                    section={route.section}
                    p={p}
                    edit={edit}
                  />
                ) : (
                  <Research
                    key={JSON.stringify(route) + p.id}
                    p={p}
                    item={item}
                    route={route}
                    go={go}
                    edit={edit}
                    shelf={base.shelf}
                    saveShelf={(shelf) => setBase((v) => ({ ...v, shelf }))}
                    back={(id) => {
                      go({ view: "Canvas" });
                      if (id) {
                        select([id]);
                        showEvidence(true);
                        const n = p.nodes.find((v) => v.id === id);
                        if (n && id !== item?.id)
                          setTimeout(() => focus(n), 100);
                      }
                    }}
                  />
                )}
              </Suspense>
            )}
          </>
        )}
      </div>
      {canvas && (
        <div className="statusbar">
          <span>{canvas ? "Policy Canvas" : route.view}</span>
          <i />
          {p.nodes.length} nodes · {p.edges.length} connections
          <div className="space" />
          {p.illustrative
            ? "Illustrative model · No validated effects"
            : "Proposed pathways · No causal inference"}
        </div>
      )}
      {dialog === "trial" && (
        <Suspense fallback={<div role="status">Opening simulation…</div>}>
          <Trial
            close={() => show("")}
            create={(sample) =>
              switchTo(
                {
                  ...library,
                  projects: [...library.projects, sample],
                  active: sample.id,
                },
                { view: "Scenario Laboratory" },
              )
            }
          />
        </Suspense>
      )}
      {dialog === "tools" && (
        <Switcher
          go={go}
          close={() => show("")}
          recent={recent}
          projects={() => show("projects")}
        />
      )}
      {(dialog === "projects" || dialog === "new") && (
        <Projects
          create={dialog === "new"}
          library={library}
          switchTo={switchTo}
          close={() => show("")}
        />
      )}
      {dialog === "export" && (
        <Modal title="Export project" close={() => show("")}>
          <button
            className="open"
            onClick={() => {
              download(p);
              show("");
            }}
          >
            <FileJson />
            <span>
              Project JSON
              <small>Editable backup with references and notes</small>
            </span>
          </button>
          <button
            className="open"
            disabled={!p.nodes.length}
            onClick={() => {
              download(p, true);
              show("");
            }}
          >
            <Image />
            <span>
              Diagram SVG<small>Scalable image of the complete canvas</small>
            </span>
          </button>
          <p>
            Exports may contain private research. Review them before sharing.
          </p>
        </Modal>
      )}
      {dialog === "help" && (
        <Modal title="Canvas guide" close={() => show("")}>
          <p>
            Open the project name to create, import or manage projects. Click a
            type to add it. Drag from a right port to a left port (bottom to top
            on a phone) or use Connect to in the inspector.
          </p>
          <p>
            + and − indicate proposed same or opposite directions. E enables, R
            requires and ~ relates. Dashed links have no reference marked
            Supporting. A solid line records a user judgment only. Amber
            diamonds mark assumptions.
          </p>
          <p>
            Shift + click multiple nodes, then group to move them together.
            Duplicate copies text only. Use Model outline for keyboard
            navigation.
          </p>
          {[
            "Ctrl / ⌘ Z · Undo",
            "Ctrl / ⌘ Shift Z · Redo",
            "Ctrl / ⌘ G · Group",
            "Ctrl / ⌘ S · Export JSON",
            "Delete · Remove selection",
            "Esc · Deselect",
            "? · Open guide",
          ].map((s) => (
            <div className="key" key={s}>
              {s}
            </div>
          ))}
        </Modal>
      )}
      {error && (
        <div className="error" role="alert">
          {error}
          <Tool name="Dismiss warning" action={() => warn("")}>
            <X />
          </Tool>
        </div>
      )}
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
restore()
  .then((initial) =>
    root.render(
      <ReactFlowProvider>
        <App initial={initial} />
      </ReactFlowProvider>,
    ),
  )
  .catch(() =>
    root.render(
      <p>
        Could not open the project library. Existing storage was left untouched.
        Check this browser’s site storage permissions before retrying.
      </p>,
    ),
  );
