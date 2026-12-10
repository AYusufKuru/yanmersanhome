/**
 * A product made with the buyer's name or personal text ("Kişiye özel" in its
 * name). Such goods have no right of withdrawal (Mesafeli Sözleşmeler
 * Yönetmeliği m.15/1-ç), like custom-size goods.
 */
export function isPersonalised(name: string, slug = "") {
  const text = name.toLocaleLowerCase("tr").replace(/\s+/g, " ");
  return text.includes("kişiye özel") || slug.startsWith("kisiye-ozel");
}
