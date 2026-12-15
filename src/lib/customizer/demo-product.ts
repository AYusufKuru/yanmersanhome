/**
 * DEMO DATA — placeholder product for the customizer preview.
 * Not in the database and not purchasable. Replace with the real product,
 * marble photos, handle models and admin-managed prices once supplied.
 */

export type MarbleId = "beyaz" | "siyah";
export type HandleId = "boncuk" | "akrilik" | "celik" | "yok";
export type CustomizerFont = { id: string; label: string };

export type CustomizerProduct = {
  slug: string;
  name: string;
  summary: string;
  demo: true;
  basePrice: number;
  /** Size the base price is for, cm. */
  defaultWidth: number;
  defaultDepth: number;
  /** Fixed stone thickness, cm. */
  thickness: number;
  minWidth: number;
  maxWidth: number;
  minDepth: number;
  maxDepth: number;
  /** TRY per cm² above / below the default area (same rule as the product page). */
  areaIncrease: number;
  areaDecrease: number;
  /** Every text zone after the first one costs this much. */
  extraTextPrice: number;
  /** Per text: characters (line breaks excluded) and lines. */
  maxChars: number;
  maxLines: number;
  /** How many separate texts the buyer may place on the top face. */
  maxTexts: number;
  /** Letter size range for engraving, cm. */
  minTextSize: number;
  maxTextSize: number;
  defaultTextSize: number;
  marbles: { id: MarbleId; label: string }[];
  handles: { id: HandleId; label: string; note: string }[];
  fonts: CustomizerFont[];
};

export const demoProducts: CustomizerProduct[] = [
  {
    slug: "mermer-tepsi-demo",
    name: "Mermer Servis Tepsisi",
    summary:
      "Ölçüsünü, mermer cinsini, kulpunu ve lazer yazısını seçebileceğiniz kişiye özel tepsi.",
    demo: true,
    basePrice: 1450,
    defaultWidth: 40,
    defaultDepth: 25,
    thickness: 1.2,
    minWidth: 30,
    maxWidth: 60,
    minDepth: 20,
    maxDepth: 40,
    areaIncrease: 0.6,
    areaDecrease: 0.4,
    extraTextPrice: 150,
    maxChars: 50,
    maxLines: 2,
    maxTexts: 3,
    // 10 punto (1 punto = 1/72 inç).
    minTextSize: (10 * 2.54) / 72,
    maxTextSize: 5,
    defaultTextSize: 2.4,
    marbles: [
      { id: "beyaz", label: "Beyaz mermer" },
      { id: "siyah", label: "Gri mermer" },
    ],
    handles: [
      { id: "boncuk", label: "Gold boncuklu", note: "Beyaz seramik boncuk" },
      { id: "akrilik", label: "Akrilik gold halkalı", note: "Şeffaf çubuk" },
      { id: "celik", label: "Çelik çubuk", note: "Fırçalanmış çelik" },
      { id: "yok", label: "Kulpsuz", note: "Sade taş" },
    ],
    fonts: [
      { id: "klasik", label: "Klasik" },
      { id: "el-yazisi", label: "El yazısı" },
    ],
  },
];

export function findDemoProduct(slug: string) {
  return demoProducts.find((product) => product.slug === slug) ?? null;
}
