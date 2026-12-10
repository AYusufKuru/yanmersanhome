"use client";

import { startTransition, useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";

/** A "Sil" button that asks before running a delete action for `id`. */
export function ConfirmDelete({
  action,
  id,
  title,
  text,
}: {
  action: (formData: FormData) => Promise<void>;
  id: string;
  title: string;
  text: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, begin] = useTransition();

  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() => setOpen(true)}
        className="inline-flex h-10 items-center rounded-lg border border-danger px-4 text-sm text-danger disabled:opacity-60"
      >
        {pending ? "Siliniyor" : "Sil"}
      </button>
      {open ? (
        <ConfirmDialog
          title={title}
          text={text}
          confirmLabel="Sil"
          tone="danger"
          pending={pending}
          onCancel={() => setOpen(false)}
          onConfirm={() => {
            setOpen(false);
            const formData = new FormData();
            formData.set("id", id);
            begin(() => action(formData));
          }}
        />
      ) : null}
    </>
  );
}

/** Submits without React's automatic form reset, so typed values survive an error. */
export function submitKeepingValues(
  event: React.FormEvent<HTMLFormElement>,
  action: (formData: FormData) => void,
) {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  startTransition(() => action(formData));
}
