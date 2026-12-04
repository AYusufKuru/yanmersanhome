"use client";

import { useEffect } from "react";

export function ProductSurface() {
  useEffect(() => {
    const root = document.querySelector(".store-surface");
    root?.classList.add("product-page");
    return () => root?.classList.remove("product-page");
  }, []);

  return null;
}
