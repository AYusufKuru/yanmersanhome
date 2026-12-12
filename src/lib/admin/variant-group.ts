/**
 * Works out a product's variant group after the admin saves its links.
 * The checked list is the group as seen from this product: checked products
 * join it, members left unchecked leave it. Keeps an existing group id so
 * links from other products stay intact.
 */
export function planVariantGroup(input: {
  selfId: string;
  selfGroup: string | null;
  linked: { id: string; group: string | null }[];
  newId: () => string;
}): { group: string | null; members: string[] } {
  const linked = input.linked.filter((item) => item.id !== input.selfId);
  if (linked.length === 0) {
    return { group: null, members: [] };
  }
  const group =
    input.selfGroup ??
    linked.find((item) => item.group !== null)?.group ??
    input.newId();
  const members = [input.selfId, ...new Set(linked.map((item) => item.id))];
  return { group, members };
}
