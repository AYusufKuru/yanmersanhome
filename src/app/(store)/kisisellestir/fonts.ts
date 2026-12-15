import { Cormorant_Garamond, Great_Vibes } from "next/font/google";
import type { FontChoice } from "@/components/customizer/customizer";

const classic = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: "600",
});

const script = Great_Vibes({
  subsets: ["latin", "latin-ext"],
  weight: "400",
});

/** Engraving fonts offered in the demo (ids match demo-product fonts). */
export const engravingFonts: FontChoice[] = [
  {
    id: "klasik",
    label: "Klasik",
    family: classic.style.fontFamily,
    weight: "600",
  },
  {
    id: "el-yazisi",
    label: "El yazısı",
    family: script.style.fontFamily,
    weight: "400",
  },
];
