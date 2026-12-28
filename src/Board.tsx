import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import {
  ReactFlow,
  Handle,
  Position,
  Background,
  MiniMap,
  MarkerType,
  BaseEdge,
  getBezierPath,
  EdgeLabelRenderer,
  useReactFlow,
  type NodeProps,
  type Node,
  type Edge,
  type EdgeProps,
} from "@xyflow/react";
import {
  Minus,
  Plus,
  Maximize,
  MousePointer2,
  Hand,
  Undo2,
  Redo2,
  Group,
  LayoutDashboard,
  PanelLeftOpen,
  BookOpen,
  Map as MapIcon,
  MousePointerClick,
  ScanLine,
} from "lucide-react";
import {
  type Project,
  type Card,
  type Link,
  link,
  card,
  supported,
  types,
} from "./project";
import { arrange, width, height, framing } from "./layout";
import { SymbolIcon, Tool, tint, colors, signs } from "./interface";
type Tile = Node<{ n: Card; mobile: boolean; group?: string }, "policy">;
import { concern } from "./project";
type Wire = Edge<{ e: Link; concern: boolean; inspect: () => void }, "wire">;
function PolicyNode({ data: { n, group, mobile } }: NodeProps<Tile>) {
  return (
    <div
      className="card"
      data-kind={n.kind}
      style={tint(n.kind)}
      title={n.label}
    >
      <Handle type="target" position={mobile ? Position.Top : Position.Left} />
      <div className="category">
        <SymbolIcon kind={n.kind} />
        {n.kind}
        {n.references.length > 0 && (
          <span className="refcount">
            <BookOpen size={14} />
            {n.references.length}
          </span>
        )}
      </div>
      <strong>{n.label || "Untitled"}</strong>
      {group && (
        <small className="group">
          <Group size={13} />
          {group}
        </small>
      )}
      <Handle
        type="source"
        position={mobile ? Position.Bottom : Position.Right}
      />
    </div>
  );
}
function WireEdge(props: EdgeProps<Wire>) {
  const [path, x, y] = getBezierPath(props);
  const e = props.data!.e;
  return (
    <>
      <BaseEdge
        id={props.id}
        path={path}
        style={props.style}
        markerEnd={props.markerEnd}
        interactionWidth={24}
      />
      <EdgeLabelRenderer>
        <button
          className={"nodrag nopan sign " + (props.selected ? "selected" : "")}
          style={{
            transform:
              "translate(-50%,-50%) translate(" + x + "px," + y + "px)",
          }}
          title={e.relation + (e.label ? " · " + e.label : "")}
          aria-label={"Inspect " + e.relation + " connection"}
          onClick={props.data!.inspect}
        >
          {signs[e.relation]}
          {e.references.length > 0 && !props.data!.concern && (
            <span className="edgeRef" title="Attached references">
              {e.references.length}
            </span>
          )}
          {props.data!.concern && (
            <span
              className="caution"
              title="Review mixed evidence or contextual concerns"
            >
              !
            </span>
          )}
          {e.label && <small>{e.label}</small>}
        </button>
      </EdgeLabelRenderer>
    </>
  );
}
const nodeTypes = { policy: PolicyNode },
  edgeTypes = { wire: WireEdge };
const duration = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 250;
type Props = {
  mobile: boolean;
  p: Project;
  edit: (p: Project, key?: string) => void;
  ids: string[];
  select: (ids: string[]) => void;
  library: boolean;
  toggle: () => void;
  back: () => void;
  next: () => void;
  canBack: boolean;
  canNext: boolean;
  group: () => void;
  dark: boolean;
  inspecting: boolean;
};
export function Board({
  mobile,
  p,
  edit,
  ids,
  select,
  library,
  toggle,
  back,
  next,
  canBack,
  canNext,
  group,
  dark,
  inspecting,
}: Props) {
  const flow = useReactFlow<Tile, Wire>();
  const [hand, pan] = useState(false),
    [zoom, scale] = useState(1),
    [mini, map] = useState(true);
  const [trace, tracePaths] = useState(false);
  const missing = p.edges.filter((e) => !supported(e, p));
  const drag = useRef(0);
  const fit = useCallback(
    (animate = true) => {
      void flow.fitView({ ...framing, duration: animate ? duration() : 0 });
    },
    [flow],
  );
  const frame = useRef<HTMLElement>(null);
  useEffect(() => {
    const container = frame.current!;
    const observer = new ResizeObserver(() => {
      if (!mobile) fit(false);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [fit, mobile]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.key === "0" &&
        !e.ctrlKey &&
        !e.metaKey &&
        e.target === document.body
      )
        fit();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [fit]);
  const nodes = useMemo<Tile[]>(
    () =>
      p.nodes.map((n) => ({
        id: n.id,
        type: "policy",
        position: mobile ? { x: n.y, y: n.x } : { x: n.x, y: n.y },
        width: mobile ? 166 : width,
        height: mobile ? 130 : height,
        selected: ids.includes(n.id),
        data: {
          n,
          mobile,
          group: p.groups.find((g) => g.id === n.group)?.title,
        },
        ariaLabel: n.kind + " " + n.label,
      })),
    [p, ids, mobile],
  );
  const edges = useMemo<Wire[]>(
    () =>
      p.edges.map((e) => {
        const selected = ids.includes(e.id);
        const adjacent = ids.includes(e.from) || ids.includes(e.to);
        const review = concern(e, p);
        const stroke = review
          ? "#c07619"
          : selected
            ? dark
              ? "#ffda26"
              : "#101010"
            : adjacent
              ? dark
                ? "#f8f6e6"
                : "#141414"
              : dark
                ? "#92a8c0"
                : "#8094aa";
        return {
          id: e.id,
          source: e.from,
          target: e.to,
          type: "wire",
          selected,
          ariaLabel: e.relation + " relationship",
          data: { e, concern: review, inspect: () => select([e.id]) },
          style: {
            stroke,
            opacity: trace && !selected && !adjacent && ids.length ? 0.19 : 1,
            strokeWidth: selected ? 3.5 : adjacent ? 2.55 : 1.75,
            strokeDasharray: supported(e, p) ? undefined : "6 5",
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: stroke,
            width: 15,
            height: 15,
          },
        };
      }),
    [p, ids, dark, select, trace],
  );
  const selectedId = inspecting ? ids[0] : undefined;
  useEffect(() => {
    if (!mobile) return;
    const timer = setTimeout(() => {
      const node = selectedId && flow.getNode(selectedId);
      if (node && frame.current) {
        void flow.setViewport(
          {
            x: frame.current.clientWidth / 2 - node.position.x - 83,
            y: frame.current.clientHeight * 0.24 - node.position.y - 48,
            zoom: 1,
          },
          { duration: duration() },
        );
      } else fit();
    }, 70);
    return () => clearTimeout(timer);
  }, [flow, fit, mobile, selectedId]);
  const available =
    ids.length > 1 &&
    ids.every((id) => p.nodes.some((n) => n.id === id && !n.group));
  return (
    <main
      ref={frame}
      className={
        "canvas " + (hand ? "pan " : "") + (zoom < 0.58 ? "overview" : "")
      }
      aria-label="Policy canvas"
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
      }}
      onDrop={(e) => {
        e.preventDefault();
        const type = types.find(
          (t) => t === e.dataTransfer.getData("text/plain"),
        );
        if (!type) return;
        const pt = flow.screenToFlowPosition({ x: e.clientX, y: e.clientY });
        const n = card(
          type,
          mobile ? pt.y - 65 : pt.x - width / 2,
          mobile ? pt.x - 83 : pt.y - height / 2,
        );
        edit({ ...p, nodes: [...p.nodes, n] });
        select([n.id]);
      }}
    >
      <ReactFlow<Tile, Wire>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        colorMode={dark ? "dark" : "light"}
        fitView
        fitViewOptions={framing}
        minZoom={0.08}
        maxZoom={2.5}
        onMove={(_, v) => scale(v.zoom)}
        deleteKeyCode={null}
        selectionKeyCode={null}
        nodesDraggable={!hand}
        nodesConnectable={!hand}
        panOnDrag={hand || [0, 1]}
        onPaneClick={() => select([])}
        onNodeClick={(event, n) => {
          if (hand) return;
          select(
            event.shiftKey
              ? ids.includes(n.id)
                ? ids.filter((i) => i !== n.id)
                : [...ids.filter((i) => p.nodes.some((t) => t.id === i)), n.id]
              : [n.id],
          );
        }}
        onNodeDragStart={() => {
          drag.current++;
        }}
        onNodesChange={(changes) => {
          const move = changes
            .map((c) =>
              mobile && c.type === "position" && c.position
                ? { ...c, position: { x: c.position.y, y: c.position.x } }
                : c,
            )
            .filter((c) => c.type === "position" && c.position);
          if (!move.length) return;
          const moved = p.nodes.map((n) => {
            const c = move.find((c) => c.type === "position" && c.id === n.id);
            if (c?.type === "position" && c.position)
              return { ...n, ...c.position };
            if (n.group) {
              for (const m of move)
                if (m.type === "position" && m.position) {
                  const orig = p.nodes.find(
                    (r) => r.id === m.id && r.group === n.group,
                  );
                  if (orig)
                    return {
                      ...n,
                      x: n.x + m.position.x - orig.x,
                      y: n.y + m.position.y - orig.y,
                    };
                }
            }
            return n;
          });
          edit({ ...p, nodes: moved }, "drag" + drag.current);
        }}
        onEdgeClick={(_, e) => select([e.id])}
        onConnect={({ source, target }) => {
          if (
            source === target ||
            p.edges.some((e) => e.from === source && e.to === target)
          )
            return;
          const e = link(source, target);
          edit({ ...p, edges: [...p.edges, e] });
          select([e.id]);
        }}
      >
        <Background gap={20} size={1.35} color={dark ? "#414139" : "#c9c9c2"} />
        {mini && (
          <MiniMap
            onClick={(_, point) =>
              void flow.setCenter(point.x, point.y, {
                zoom: flow.getZoom(),
                duration: duration(),
              })
            }
            pannable
            zoomable
            nodeColor={(n) => colors[(n as Tile).data.n.kind]}
            nodeBorderRadius={7}
            maskColor={dark ? "#090f1977" : "#dce5ef77"}
          />
        )}
      </ReactFlow>

      <div className="tools floating">
        {!library && (
          <>
            <Tool name="Node library" action={toggle}>
              <PanelLeftOpen />
            </Tool>
            <i />
          </>
        )}
        <Tool name="Select and move" action={() => pan(false)} active={!hand}>
          <MousePointer2 />
        </Tool>
        <Tool name="Pan" action={() => pan(true)} active={hand}>
          <Hand />
        </Tool>
        <i />
        <Tool name="Undo" disabled={!canBack} action={back}>
          <Undo2 />
        </Tool>
        <Tool name="Redo" disabled={!canNext} action={next}>
          <Redo2 />
        </Tool>
        <i />
        <Tool
          name="Group selected nodes (Shift + click)"
          action={group}
          disabled={!available}
        >
          <Group />
        </Tool>
        <Tool
          name="Spotlight links of selection"
          active={trace}
          action={() => tracePaths(!trace)}
        >
          <ScanLine />
        </Tool>
        <button
          className="layout"
          disabled={nodes.length < 2}
          onClick={() => {
            edit({ ...p, nodes: arrange(p) });
            setTimeout(() => fit(), 60);
          }}
          title="Auto layout"
          aria-label="Auto layout"
        >
          <LayoutDashboard />
          <span>Auto layout</span>
        </button>
      </div>
      {!nodes.length && (
        <div className="empty">
          <MousePointerClick size={31} />
          <h2>Start your policy model</h2>
          <p>
            Choose a node, then connect it to another to describe a proposed
            pathway.
          </p>
          <button
            className="primary"
            onClick={() => {
              const n = card("Intervention", 0, 0);
              edit({ ...p, nodes: [n] });
              select([n.id]);
              if (!mobile) setTimeout(() => fit(), 50);
            }}
          >
            <Plus />
            Add intervention
          </button>
        </div>
      )}
      <div className="controls floating">
        <Tool
          name="Zoom out"
          action={() => void flow.zoomOut({ duration: duration() })}
        >
          <Minus />
        </Tool>
        <button
          className="percent"
          title="Reset zoom"
          onClick={() => void flow.zoomTo(1, { duration: duration() })}
        >
          {Math.round(zoom * 100)}%
        </button>
        <Tool
          name="Zoom in"
          action={() => void flow.zoomIn({ duration: duration() })}
        >
          <Plus />
        </Tool>
        <i />
        <Tool name="Fit model" action={() => fit()}>
          <Maximize />
        </Tool>
        <Tool name="Toggle minimap" action={() => map(!mini)} active={mini}>
          <MapIcon />
        </Tool>
      </div>
      <button
        className={"legend " + (inspecting ? "detail" : "")}
        disabled={!missing.length}
        aria-label="Inspect next link without a supporting reference"
        onClick={() => {
          const edge =
            missing[
              (missing.findIndex((e) => ids.includes(e.id)) + 1) %
                missing.length
            ];
          select([edge.id]);
          if (!mobile)
            void flow.fitView({
              nodes: [{ id: edge.from }, { id: edge.to }],
              padding: 0.36,
              duration: duration(),
              maxZoom: 1.1,
            });
        }}
      >
        <span />
        {missing.length} without support
      </button>
    </main>
  );
}
