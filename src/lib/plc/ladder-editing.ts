import type { BranchNode, InstructionNode, LadderItem, LadderRung } from "./types";
import { uid } from "./util";

export function findItem(items: LadderItem[], id: string): LadderItem | undefined {
  for (const item of items) {
    if (item.id === id) return item;
    if (item.type === "branch") {
      for (const path of item.paths) {
        const found = findItem(path, id);
        if (found) return found;
      }
    }
  }
  return undefined;
}

export function findInstruction(
  items: LadderItem[],
  id: string,
): InstructionNode | undefined {
  const item = findItem(items, id);
  return item?.type === "instruction" ? item : undefined;
}

export function findBranch(items: LadderItem[], id: string): BranchNode | undefined {
  const item = findItem(items, id);
  return item?.type === "branch" ? item : undefined;
}

export function updateInstruction(
  rungs: LadderRung[],
  id: string,
  patch: Partial<Pick<InstructionNode, "opcode" | "operands">>,
): LadderRung[] {
  const visit = (items: LadderItem[]): LadderItem[] =>
    items.map((item) => {
      if (item.type === "instruction") {
        if (item.id !== id) return item;
        return {
          ...item,
          ...patch,
          operands: patch.operands ? [...patch.operands] : item.operands,
        };
      }
      return { ...item, paths: item.paths.map(visit) };
    });
  return rungs.map((rung) => ({ ...rung, items: visit(rung.items) }));
}

export function insertInRung(
  rungs: LadderRung[],
  rungId: string,
  item: LadderItem,
): LadderRung[] {
  return rungs.map((rung) =>
    rung.id === rungId ? { ...rung, items: [...rung.items, item] } : rung,
  );
}

export function insertAfter(
  rungs: LadderRung[],
  targetId: string | null,
  item: LadderItem,
): LadderRung[] {
  if (!targetId) {
    const last = rungs[rungs.length - 1];
    if (!last) return rungs;
    return insertInRung(rungs, last.id, item);
  }
  const visit = (items: LadderItem[], found: boolean): { items: LadderItem[]; found: boolean } => {
    const next: LadderItem[] = [];
    let didFind = found;
    for (const current of items) {
      next.push(current);
      if (!didFind && current.id === targetId) {
        next.push(item);
        didFind = true;
        continue;
      }
      if (!didFind && current.type === "branch") {
        let branchFound = false;
        const paths = current.paths.map((path) => {
          if (branchFound) return path;
          const result = visit(path, false);
          if (result.found) branchFound = true;
          return result.items;
        });
        if (branchFound) {
          next[next.length - 1] = { ...current, paths };
          didFind = true;
        }
      }
    }
    return { items: next, found: didFind };
  };

  let inserted = false;
  const updated = rungs.map((rung) => {
    if (inserted) return rung;
    const result = visit(rung.items, false);
    if (result.found) {
      inserted = true;
      return { ...rung, items: result.items };
    }
    return rung;
  });
  return inserted ? updated : insertInRung(rungs, rungs[rungs.length - 1]?.id ?? "", item);
}

export function deleteItem(rungs: LadderRung[], targetId: string): LadderRung[] {
  const visit = (items: LadderItem[]): LadderItem[] =>
    items
      .filter((item) => item.id !== targetId)
      .map((item) => {
        if (item.type !== "branch") return item;
        const paths = item.paths.map(visit);
        return { ...item, paths };
      })
      .filter((item) => {
        if (item.type !== "branch") return true;
        return item.paths.some((path) => path.length > 0);
      });
  return rungs.map((rung) => ({ ...rung, items: visit(rung.items) }));
}

export function wrapInBranch(rungs: LadderRung[], targetId: string): LadderRung[] {
  const visit = (items: LadderItem[]): LadderItem[] =>
    items.map((item) => {
      if (item.id === targetId) {
        return {
          id: uid("br"),
          type: "branch",
          paths: [[item], []],
        } satisfies BranchNode;
      }
      if (item.type === "branch") {
        return { ...item, paths: item.paths.map(visit) };
      }
      return item;
    });
  return rungs.map((rung) => ({ ...rung, items: visit(rung.items) }));
}

export function addBranchLane(rungs: LadderRung[], branchId: string): LadderRung[] {
  const visit = (items: LadderItem[]): LadderItem[] =>
    items.map((item) => {
      if (item.type === "branch") {
        if (item.id === branchId) {
          return { ...item, paths: [...item.paths, []] };
        }
        return { ...item, paths: item.paths.map(visit) };
      }
      return item;
    });
  return rungs.map((rung) => ({ ...rung, items: visit(rung.items) }));
}

export function removeBranchLane(
  rungs: LadderRung[],
  branchId: string,
  pathIndex: number,
): LadderRung[] {
  const visit = (items: LadderItem[]): LadderItem[] =>
    items.map((item) => {
      if (item.type === "branch") {
        if (item.id === branchId) {
          const paths = item.paths.filter((_, index) => index !== pathIndex);
          return { ...item, paths: paths.length > 0 ? paths : [[]] };
        }
        return { ...item, paths: item.paths.map(visit) };
      }
      return item;
    });
  return rungs.map((rung) => ({ ...rung, items: visit(rung.items) }));
}

export function insertIntoBranchLane(
  rungs: LadderRung[],
  branchId: string,
  pathIndex: number,
  item: LadderItem,
): LadderRung[] {
  const visit = (items: LadderItem[]): LadderItem[] =>
    items.map((current) => {
      if (current.type === "branch") {
        if (current.id === branchId) {
          const paths = current.paths.map((path, index) =>
            index === pathIndex ? [...path, item] : path,
          );
          return { ...current, paths };
        }
        return { ...current, paths: current.paths.map(visit) };
      }
      return current;
    });
  return rungs.map((rung) => ({ ...rung, items: visit(rung.items) }));
}

export function replaceRungItems(
  rungs: LadderRung[],
  rungId: string,
  items: LadderItem[],
): LadderRung[] {
  return rungs.map((rung) => (rung.id === rungId ? { ...rung, items } : rung));
}

export function setRungComment(
  rungs: LadderRung[],
  rungId: string,
  comment: string,
): LadderRung[] {
  return rungs.map((rung) => (rung.id === rungId ? { ...rung, comment } : rung));
}

export function addRung(rungs: LadderRung[]): LadderRung[] {
  return [...rungs, { id: uid("rung"), comment: "New rung", items: [] }];
}

export function removeRung(rungs: LadderRung[], rungId: string): LadderRung[] {
  if (rungs.length <= 1) return rungs;
  return rungs.filter((rung) => rung.id !== rungId);
}

export function duplicateRung(rungs: LadderRung[], rungId: string): LadderRung[] {
  const index = rungs.findIndex((rung) => rung.id === rungId);
  if (index < 0) return rungs;
  const clone = cloneItems(rungs[index].items);
  const next = [...rungs];
  next.splice(index + 1, 0, {
    id: uid("rung"),
    comment: rungs[index].comment,
    items: clone,
  });
  return next;
}

export function cloneItems(items: LadderItem[]): LadderItem[] {
  return items.map((item) => {
    if (item.type === "instruction") {
      return { ...item, id: uid("ins"), operands: [...item.operands] };
    }
    return {
      ...item,
      id: uid("br"),
      paths: item.paths.map((path) => cloneItems(path)),
    };
  });
}

export function countInstructionsInRungs(rungs: LadderRung[]): number {
  let count = 0;
  const visit = (items: LadderItem[]) => {
    for (const item of items) {
      if (item.type === "instruction") count += 1;
      else for (const path of item.paths) visit(path);
    }
  };
  for (const rung of rungs) visit(rung.items);
  return count;
}

export function flattenProgram(rungs: LadderRung[]): InstructionNode[] {
  const result: InstructionNode[] = [];
  const visit = (items: LadderItem[]) => {
    for (const item of items) {
      if (item.type === "instruction") result.push(item);
      else for (const path of item.paths) visit(path);
    }
  };
  for (const rung of rungs) visit(rung.items);
  return result;
}
