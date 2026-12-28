import { shelfSchema, emptyShelf, type Shelf } from "./evidence/model";
import { get, update } from "idb-keyval";
import { parseProject, type Project, uid } from "./project";
import { templates } from "./examples";
export type Library = { projects: Project[]; active: string; shelf: Shelf };
type Saved = Library & { revision?: string };
const key = "policylab.library.v6";
let revision: string | undefined;
let loaded: Library | undefined;
let queue = Promise.resolve();
export async function restore(): Promise<Library> {
  const current = await get<Saved>(key);
  const saved =
    current ??
    (await get<Saved>("policylab.library.v5")) ??
    (await get<Saved>("policylab.library.v4")) ??
    (await get<Saved>("policylab.library.v3")) ??
    (await get<Saved>("policylab.library.v2")) ??
    (await get<Saved>("policylab.library.v1"));
  if (saved === undefined) {
    const projects = templates();
    return { projects, active: projects[0].id, shelf: emptyShelf() };
  }
  const projects = saved.projects.map(parseProject);
  if (
    !projects.some((p) => p.id === saved.active) ||
    new Set(projects.map((p) => p.id)).size !== projects.length
  )
    throw Error("Invalid library");
  revision = current?.revision;
  const result = {
    projects,
    active: saved.active,
    shelf: saved.shelf ? shelfSchema.parse(saved.shelf) : emptyShelf(),
  };
  if (current) loaded = result;
  return result;
}
export class Conflict extends Error {}
export function save(library: Library) {
  if (
    loaded &&
    loaded.shelf === library.shelf &&
    library.active === loaded.active &&
    library.projects.every((p, i) => p === loaded?.projects[i]) &&
    library.projects.length === loaded.projects.length
  )
    return Promise.resolve();
  loaded = undefined;
  const task = queue.then(async () => {
    const next = uid();
    await update<Saved>(key, (old) => {
      if (old?.revision !== revision) throw new Conflict();
      return { ...library, revision: next };
    });
    revision = next;
  });
  queue = task.catch(() => {});
  return task;
}
