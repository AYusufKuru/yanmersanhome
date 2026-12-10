"use client";

import { type FormEvent, useId, useState } from "react";
import {
  type FieldErrors,
  fieldInvalid,
  fieldMissing,
} from "@/lib/field-errors";

/** Red frame for an input the hook marked with aria-invalid. */
export const invalidClass =
  "aria-invalid:border-danger aria-invalid:bg-danger/5 aria-invalid:focus:border-danger";

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

function isControl(element: Element): element is Control {
  return (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement
  );
}

/**
 * Per-field form errors: the browser's own checks (required, type, pattern,
 * minLength) run on submit and block it, and errors the server sends back are
 * shown the same way. A field's message clears as soon as it is edited.
 */
export function useFieldErrors(server?: FieldErrors) {
  const id = useId();
  const [errors, setErrors] = useState<FieldErrors>(server ?? {});
  const [lastServer, setLastServer] = useState(server);
  if (server !== lastServer) {
    setLastServer(server);
    setErrors(server ?? {});
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const found: FieldErrors = {};
    let first: Control | undefined;
    let blocked = false;
    for (const element of Array.from(event.currentTarget.elements)) {
      if (!isControl(element) || !element.name || element.disabled) {
        continue;
      }
      if (element.type === "hidden" || element.type === "submit") {
        continue;
      }
      const blank =
        element.required &&
        element.type !== "checkbox" &&
        element.value.trim() === "";
      if (!blank && element.validity.valid) {
        continue;
      }
      blocked = true;
      // A required checkbox (terms) has its own wording and button state.
      if (element.type === "checkbox" || element.name in found) {
        continue;
      }
      found[element.name] =
        blank || element.validity.valueMissing ? fieldMissing : fieldInvalid;
      first ??= element;
    }
    if (blocked) {
      event.preventDefault();
      setErrors(found);
      first?.focus();
    }
  }

  function onChange(event: FormEvent<HTMLFormElement>) {
    const target = event.target;
    if (target instanceof Element && isControl(target) && errors[target.name]) {
      const name = target.name;
      setErrors((current) => {
        const next = { ...current };
        delete next[name];
        return next;
      });
    }
  }

  return {
    /** Spread on the <form>: turns off browser bubbles, runs the checks. */
    formProps: { noValidate: true, onSubmit, onChange },
    /** Spread on the input. */
    field(name: string) {
      return errors[name]
        ? { "aria-invalid": true, "aria-describedby": `${id}-${name}` }
        : {};
    },
    /** Message placed between the label text and the input. */
    error(name: string) {
      return errors[name] ? (
        <span
          id={`${id}-${name}`}
          className="mt-1 flex items-center gap-1.5 text-xs font-medium text-danger"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-danger text-[10px] leading-none text-background"
          >
            !
          </span>
          {errors[name]}
        </span>
      ) : null;
    },
  };
}
