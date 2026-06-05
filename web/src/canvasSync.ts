import type { ExcalidrawElement } from "@excalidraw/excalidraw";

const NODE_TYPES = new Set(["rectangle", "diamond", "ellipse"]);

const MANAGED_PREFIXES = ["node-", "label-", "edge-", "group-"];

function isManagedId(id: string): boolean {
  return MANAGED_PREFIXES.some((prefix) => id.startsWith(prefix));
}

export function detectNewNodeElements(
  previousElements: readonly ExcalidrawElement[],
  currentElements: readonly ExcalidrawElement[],
): ExcalidrawElement[] {
  const prevIds = new Set(previousElements.map((e) => e.id));
  return currentElements.filter(
    (e) => !prevIds.has(e.id) && NODE_TYPES.has(e.type) && !isManagedId(e.id),
  );
}

export function detectDeletedNodeElements(
  previousElements: readonly ExcalidrawElement[],
  currentElements: readonly ExcalidrawElement[],
): ExcalidrawElement[] {
  const currentById = new Map(currentElements.map((e) => [e.id, e]));
  return previousElements.filter(
    (e) => {
      if (!e.id.startsWith("node-")) return false;
      const current = currentById.get(e.id);
      return !current || (current as any).isDeleted;
    },
  );
}

export function detectDeletedEdgeElements(
  previousElements: readonly ExcalidrawElement[],
  currentElements: readonly ExcalidrawElement[],
): ExcalidrawElement[] {
  const currentById = new Map(currentElements.map((e) => [e.id, e]));
  return previousElements.filter(
    (e) => {
      if (!e.id.startsWith("edge-") || e.id.startsWith("edge-label-") || e.type !== "arrow") return false;
      const current = currentById.get(e.id);
      return !current || (current as any).isDeleted;
    },
  );
}

export function detectMovedNodeElements(
  previousElements: readonly ExcalidrawElement[],
  currentElements: readonly ExcalidrawElement[],
): ExcalidrawElement[] {
  const prevById = new Map(previousElements.map((e) => [e.id, e]));
  return currentElements.filter((e) => {
    if (!e.id.startsWith("node-")) return false;
    const prev = prevById.get(e.id);
    if (!prev) return false;
    return e.x !== prev.x || e.y !== prev.y;
  });
}

export function detectEditedTextElements(
  previousElements: readonly ExcalidrawElement[],
  currentElements: readonly ExcalidrawElement[],
): ExcalidrawElement[] {
  const prevById = new Map(previousElements.map((e) => [e.id, e]));
  return currentElements.filter((e) => {
    if (e.type !== "text") return false;
    const containerId = (e as any).containerId as string | null;
    if (!containerId) return false;
    if (!containerId.startsWith("node-") && !containerId.startsWith("edge-")) return false;
    const prev = prevById.get(e.id);
    if (!prev) return false;
    return (e as any).text !== (prev as any).text;
  });
}

export function detectNewArrowElements(
  previousElements: readonly ExcalidrawElement[],
  currentElements: readonly ExcalidrawElement[],
): ExcalidrawElement[] {
  const prevIds = new Set(previousElements.map((e) => e.id));
  return currentElements.filter((e) => {
    if (prevIds.has(e.id)) return false;
    if (e.type !== "arrow") return false;
    if (isManagedId(e.id)) return false;
    const startBinding = (e as any).startBinding as { elementId: string } | null;
    const endBinding = (e as any).endBinding as { elementId: string } | null;
    if (!startBinding || !endBinding) return false;
    if (!startBinding.elementId.startsWith("node-")) return false;
    if (!endBinding.elementId.startsWith("node-")) return false;
    return true;
  });
}