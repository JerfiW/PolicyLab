import { useState } from "react";
import {
  Plus,
  Copy,
  Trash2,
  Upload,
  Pencil,
  ArrowRight,
  FolderOpen,
} from "lucide-react";
import { Modal, Tool } from "./interface";
import { type Project, blank, fresh, parseProject } from "./project";
import { templates } from "./examples";
import type { Library } from "./storage";
export function Projects({
  create,
  library,
  switchTo,
  close,
}: {
  create?: boolean;
  library: Library;
  switchTo: (l: Library) => void;
  close: () => void;
}) {
  const [mode, set] = useState<"new" | "edit" | "delete" | "list">(
    create ? "new" : "list",
  );
  const [query, search] = useState("");
  const [picked, pick] = useState<Project>();
  const [error, warn] = useState("");
  const [examples, show] = useState(false);
  const list = examples ? templates() : library.projects;
  function add(p: Project) {
    switchTo({ ...library, projects: [...library.projects, p], active: p.id });
  }
  async function upload(file: File) {
    try {
      if (file.size > 24 * 1024 * 1024) throw Error("File exceeds 24 MiB.");
      const p = parseProject(JSON.parse(await file.text()));
      add(fresh(p));
    } catch (e) {
      warn(
        e instanceof SyntaxError ? "Invalid JSON file." : (e as Error).message,
      );
    }
  }
  return (
    <Modal
      title={
        mode === "list"
          ? "Projects"
          : mode === "new"
            ? "New project"
            : mode === "edit"
              ? "Edit project"
              : "Delete project?"
      }
      close={close}
    >
      {mode === "list" ? (
        <>
          <div className="row">
            <button className="primary" onClick={() => set("new")}>
              <Plus />
              New project
            </button>
            <label className="btn upload">
              <Upload />
              Import JSON
              <input
                type="file"
                aria-label="Import JSON"
                accept=".json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void upload(file);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          {error && <p role="alert">{error}</p>}
          <div className="tabs">
            <button
              className={!examples ? "chosen" : ""}
              onClick={() => show(false)}
            >
              On this device
            </button>
            <button
              className={examples ? "chosen" : ""}
              onClick={() => show(true)}
            >
              Examples
            </button>
          </div>
          <input
            type="search"
            name="project-filter"
            autoComplete="off"
            aria-label="Filter projects"
            placeholder="Find a project…"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <div className="files">
            {!list.some((p) =>
              p.name.toLowerCase().includes(query.toLowerCase()),
            ) && (
              <p role="status">
                No matching projects. Clear the search or create a project.
              </p>
            )}
            {list
              .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
              .map((p) => (
                <div
                  className="file"
                  key={p.id}
                  data-open={p.id === library.active}
                >
                  <button
                    className="open"
                    onClick={() =>
                      examples ? add(p) : switchTo({ ...library, active: p.id })
                    }
                  >
                    <FolderOpen />
                    <span>
                      {p.name}
                      <small>
                        {p.illustrative ? "Illustrative · " : ""}
                        {p.nodes.length} nodes
                        {p.experiments.length
                          ? " / " + p.experiments.length + " simulations"
                          : ""}
                        {p.assessments.length
                          ? " / " + p.assessments.length + " appraisals"
                          : ""}{" "}
                        {p.id === library.active ? "· Open" : ""}
                      </small>
                    </span>
                  </button>
                  {examples ? (
                    <Tool name="Use example" action={() => add(p)}>
                      <ArrowRight />
                    </Tool>
                  ) : (
                    <>
                      <Tool
                        name={"Edit " + p.name}
                        action={() => {
                          pick(p);
                          set("edit");
                        }}
                      >
                        <Pencil />
                      </Tool>
                      <Tool
                        name={"Duplicate " + p.name}
                        action={() =>
                          add(fresh(p, p.name.slice(0, 150) + " copy"))
                        }
                      >
                        <Copy />
                      </Tool>
                      <Tool
                        name={"Delete " + p.name}
                        action={() => {
                          pick(p);
                          set("delete");
                        }}
                      >
                        <Trash2 />
                      </Tool>
                    </>
                  )}
                </div>
              ))}
          </div>
          <p>
            Saved in this browser only. Export JSON to keep a backup. Imports
            open as new copies.
          </p>
        </>
      ) : mode === "delete" ? (
        <>
          <p>
            Remove “{picked!.name}” and its references from this browser? This
            cannot be undone.
          </p>
          <footer>
            <button className="btn" onClick={() => set("list")}>
              Cancel
            </button>
            <button
              className="danger"
              onClick={() => {
                const projects = library.projects.filter(
                  (p) => p.id !== picked!.id,
                );
                if (!projects.length) projects.push(blank("Untitled project"));
                switchTo({
                  ...library,
                  projects,
                  active:
                    picked!.id === library.active
                      ? projects[0].id
                      : library.active,
                });
              }}
            >
              Delete project
            </button>
          </footer>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const name = String(form.get("name")).trim(),
              summary = String(form.get("summary"));
            if (!name) {
              warn("Enter a project name.");
              return;
            }
            if (mode === "new") add({ ...blank(name), summary });
            else
              switchTo({
                ...library,
                projects: library.projects.map((p) =>
                  p.id === picked!.id
                    ? { ...p, name, summary, updated: new Date().toISOString() }
                    : p,
                ),
              });
          }}
        >
          <label>
            Project name
            <input
              name="name"
              autoComplete="off"
              autoFocus={!matchMedia("(pointer:coarse)").matches}
              required
              maxLength={160}
              defaultValue={mode === "edit" ? picked?.name : ""}
            />
          </label>
          <label>
            Purpose
            <textarea
              name="summary"
              maxLength={4000}
              defaultValue={mode === "edit" ? picked?.summary : ""}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <footer>
            <button type="button" className="btn" onClick={() => set("list")}>
              Cancel
            </button>
            <button className="primary">
              {mode === "new" ? "Create project" : "Save changes"}
            </button>
          </footer>
        </form>
      )}
    </Modal>
  );
}
