import type { z } from "zod";

// One wording for every form, shown above the field it belongs to.
export const fieldMissing = "Boş bırakılamaz.";
export const fieldInvalid = "Hatalı değer girdiniz.";

export type FieldErrors = Record<string, string>;

/**
 * Splits a Zod error into per-field messages for the fields the buyer can see
 * and one general message for anything else (hidden inputs, checkboxes).
 * Values are never echoed into the messages.
 */
export function fieldIssues(
  error: z.ZodError,
  formData: FormData,
  notFields: readonly string[] = [],
): { fieldErrors?: FieldErrors; error?: string } {
  const fieldErrors: FieldErrors = {};
  let general: string | undefined;
  for (const issue of error.issues) {
    const name = issue.path[0];
    if (typeof name !== "string" || notFields.includes(name)) {
      general ??= issue.message;
      continue;
    }
    if (name in fieldErrors) {
      continue;
    }
    const raw = formData.get(name);
    fieldErrors[name] =
      typeof raw !== "string" || raw.trim() === ""
        ? fieldMissing
        : fieldInvalid;
  }
  return {
    ...(Object.keys(fieldErrors).length > 0 ? { fieldErrors } : {}),
    ...(general ? { error: general } : {}),
  };
}
