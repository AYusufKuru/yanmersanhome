"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  addImportedReview,
  type AddReviewState,
} from "@/app/admin/(panel)/yorumlar/actions";
import { primaryButton } from "@/components/admin/admin-ui";
import { useAdminToast } from "@/components/admin/admin-toast";
import { submitKeepingValues } from "@/components/admin/confirm-delete";

const inputClass =
  "h-10 w-full rounded-lg border border-line bg-card px-3 text-base text-espresso outline-none focus:border-coffee focus:ring-2 focus:ring-coffee/15 sm:text-sm";

export function ReviewImportForm({
  products,
}: {
  products: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState<AddReviewState, FormData>(
    addImportedReview,
    {},
  );
  const notify = useAdminToast();
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      notify("Yorum eklendi.");
      // Keep the chosen product and platform for the next review.
      const current = form.current;
      if (current) {
        for (const name of ["authorName", "body", "date"]) {
          const field = current.elements.namedItem(name);
          if (
            field instanceof HTMLInputElement ||
            field instanceof HTMLTextAreaElement
          ) {
            field.value = "";
          }
        }
      }
    }
  }, [state, notify]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <form
      ref={form}
      action={action}
      onSubmit={(event) => submitKeepingValues(event, action)}
      className="grid gap-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2 text-sm text-espresso">
          <span className="font-medium">Ürün</span>
          <select name="productId" required className={inputClass}>
            <option value="">Seçin</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm text-espresso">
          <span className="font-medium">Yazan kişi</span>
          <input
            name="authorName"
            required
            maxLength={60}
            autoComplete="off"
            placeholder="Ayşe K."
            className={inputClass}
          />
        </label>
        <label className="grid gap-2 text-sm text-espresso">
          <span className="font-medium">Puan</span>
          <select
            name="rating"
            required
            defaultValue="5"
            className={inputClass}
          >
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>
                {"★".repeat(value)} ({value})
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm text-espresso">
          <span className="font-medium">Yazıldığı tarih</span>
          <input name="date" type="date" max={today} className={inputClass} />
          <span className="text-xs leading-5 text-muted">
            Boş bırakırsanız bugünün tarihi yazılır.
          </span>
        </label>
        <label className="grid gap-2 text-sm text-espresso sm:col-span-2">
          <span className="font-medium">Platform (isteğe bağlı)</span>
          <input
            name="source"
            maxLength={40}
            autoComplete="off"
            placeholder="Trendyol"
            className={inputClass}
          />
          <span className="text-xs leading-5 text-muted">
            Yazarsanız yorumun altında küçük harflerle &quot;Trendyol
            üzerinden&quot; gibi görünür.
          </span>
        </label>
      </div>
      <label className="grid gap-2 text-sm text-espresso">
        <span className="font-medium">Yorum</span>
        <textarea
          name="body"
          required
          maxLength={2000}
          rows={4}
          className="w-full rounded-lg border border-line bg-card px-3 py-2 text-base text-espresso outline-none focus:border-coffee focus:ring-2 focus:ring-coffee/15 sm:text-sm"
        />
      </label>
      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <div>
        <button
          type="submit"
          disabled={pending}
          className={`${primaryButton} disabled:opacity-60`}
        >
          {pending ? "Ekleniyor" : "Yorumu ekle"}
        </button>
      </div>
    </form>
  );
}
