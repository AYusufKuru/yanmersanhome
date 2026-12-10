/** Parent path, used when there is no page to go back to. */
export function parentPath(pathname: string) {
  const parent = pathname.split("/").filter(Boolean).slice(0, -1);
  // These prefixes have no page of their own: go home instead of to a 404.
  const noIndex = ["kategori", "stok-bildirimi", "siparis", "urun"];
  if (
    parent.length === 0 ||
    (parent.length === 1 && noIndex.includes(parent[0]))
  ) {
    return "/";
  }
  return `/${parent.join("/")}`;
}
