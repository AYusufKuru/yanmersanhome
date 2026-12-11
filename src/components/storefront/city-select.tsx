"use client";

import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { districts } from "@/lib/districts";
import { provinces } from "@/lib/provinces";

/** Lower-case and drop Turkish marks, so "canakkale" finds "Çanakkale". */
function fold(value: string) {
  return value
    .toLocaleLowerCase("tr-TR")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")
    .replace(/â/g, "a")
    .trim();
}

function matches(items: readonly string[], query: string): string[] {
  const needle = fold(query);
  if (!needle) {
    return [...items];
  }
  const starts = items.filter((name) => fold(name).startsWith(needle));
  const contains = items.filter(
    (name) => !fold(name).startsWith(needle) && fold(name).includes(needle),
  );
  return [...starts, ...contains];
}

/** Writes a value the way typing would, so form-level onChange still runs. */
function setNativeValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`h-4 w-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
    >
      <path
        d="m6 9 6 6 6-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        d="m5 12.5 4.5 4.5L19 7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type FieldProps = {
  name: string;
  defaultValue?: string;
  required?: boolean;
  className: string;
  /** Spread from useFieldErrors().field(name). */
  fieldProps?: object;
};

type SearchSelectProps = FieldProps & {
  items: readonly string[];
  placeholder: string;
  listLabel: string;
  /** Shown when there is nothing to list at all (no items). */
  noItemsText: string;
  emptyText: string;
  onValueChange?: (value: string) => void;
};

/**
 * Searchable picker styled like the store's inputs. The value is still a
 * plain text input, so the server-side check stays the same.
 */
function SearchSelect({
  name,
  defaultValue = "",
  required,
  className,
  fieldProps,
  items,
  placeholder,
  listLabel,
  noItemsText,
  emptyText,
  onValueChange,
}: SearchSelectProps) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  // A saved "trabzon" shows as the listed "Trabzon".
  const [value, setValue] = useState(
    () =>
      items.find((item) => fold(item) === fold(defaultValue)) ?? defaultValue,
  );
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const options = useMemo(() => matches(items, query), [items, query]);

  // On opening, bring the chosen city into view instead of the list top.
  useEffect(() => {
    const list = listRef.current;
    const chosen = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    // Scroll only the list, so the page or modal does not jump.
    if (open && list && chosen) {
      list.scrollTop =
        chosen.offsetTop - list.clientHeight / 2 + chosen.offsetHeight / 2;
    }
  }, [open]);

  function show(nextQuery = "") {
    setQuery(nextQuery);
    const list = matches(items, nextQuery);
    const current = list.indexOf(value);
    setActive(current >= 0 ? current : 0);
    setOpen(true);
  }

  function choose(item: string) {
    const input = inputRef.current;
    if (input) {
      setNativeValue(input, item);
    }
    setValue(item);
    setOpen(false);
  }

  function scrollTo(index: number) {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${index}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        show(query);
        return;
      }
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = Math.min(Math.max(active + step, 0), options.length - 1);
      setActive(next);
      scrollTo(next);
    } else if (event.key === "Enter" && open && options[active]) {
      event.preventDefault();
      choose(options[active]);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <input
        {...fieldProps}
        ref={inputRef}
        name={name}
        value={value}
        required={required}
        minLength={2}
        maxLength={40}
        // Only the list fills this field; no browser history or autofill.
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          open && options[active] ? `${listId}-${active}` : undefined
        }
        placeholder={placeholder}
        onChange={(event) => {
          setValue(event.target.value);
          onValueChange?.(event.target.value);
          show(event.target.value);
        }}
        onFocus={() => show("")}
        onClick={() => (open ? undefined : show(""))}
        onBlur={() => {
          // Only a listed item may stay: a full name typed in any case
          // ("istanbul") becomes the listed one, anything else is cleared.
          const next = items.find((item) => fold(item) === fold(value)) ?? "";
          if (next !== value && inputRef.current) {
            setNativeValue(inputRef.current, next);
            setValue(next);
          }
          setOpen(false);
        }}
        onKeyDown={onKeyDown}
        className={`${className} cursor-pointer pr-10`}
      />
      <span className="pointer-events-none absolute right-3.5 top-1/2 mt-[3px] -translate-y-1/2 text-espresso/60">
        <ChevronIcon open={open} />
      </span>

      {open ? (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={listLabel}
          className="absolute left-0 right-0 z-30 mt-2 max-h-64 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-card p-1.5 shadow-[0_22px_50px_-24px_rgba(74,52,38,0.55)]"
        >
          {options.length > 0 ? (
            options.map((item, index) => {
              const selected = item === value;
              return (
                <li
                  key={item}
                  id={`${listId}-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={selected}
                  // Keeps focus in the input so blur does not close first.
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActive(index)}
                  onClick={(event) => {
                    // Inside a <label>: stop it re-clicking the input.
                    event.preventDefault();
                    choose(item);
                  }}
                  className={`flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors ${
                    index === active
                      ? "bg-cream text-espresso"
                      : "text-espresso/85"
                  } ${selected ? "font-medium text-coffee" : ""}`}
                >
                  {item}
                  {selected ? (
                    <span className="text-coffee">
                      <CheckIcon />
                    </span>
                  ) : null}
                </li>
              );
            })
          ) : (
            <li className="px-3 py-2 text-sm text-espresso/60">
              {items.length > 0 ? emptyText : noItemsText}
            </li>
          )}
        </ul>
      ) : null}
    </div>
  );
}

export function CitySelect(
  props: FieldProps & { onValueChange?: (value: string) => void },
) {
  return (
    <SearchSelect
      {...props}
      items={provinces}
      placeholder="Şehir seçin"
      listLabel="Şehirler"
      noItemsText="Şehir bulunamadı."
      emptyText="Şehir bulunamadı."
    />
  );
}

/** The listed province a typed city stands for ("istanbul" → "İstanbul"). */
function provinceOf(city: string) {
  const needle = fold(city);
  return needle ? provinces.find((name) => fold(name) === needle) : undefined;
}

/**
 * District picker that lists the chosen city's districts. Picking another
 * city empties it; with an unknown city it stays a plain text field.
 */
export function DistrictSelect({
  city,
  defaultValue = "",
  ...props
}: FieldProps & { city: string }) {
  const province = provinceOf(city);
  const [initialProvince] = useState(province);
  return (
    <SearchSelect
      {...props}
      key={province ?? "none"}
      defaultValue={province === initialProvince ? defaultValue : ""}
      items={province ? (districts[province] ?? []) : []}
      placeholder={province ? "İlçe seçin" : "Önce şehir seçin"}
      listLabel="İlçeler"
      noItemsText="Önce şehir seçin."
      emptyText="İlçe bulunamadı."
    />
  );
}

/**
 * Şehir and İlçe labels side by side; the district list follows the city.
 * Keeps the city in its own state, so a parent re-key resets both.
 */
export function CityDistrictFields({
  labelClass,
  inputClass,
  cityName,
  districtName,
  cityDefault = "",
  districtDefault = "",
  field,
  error,
}: {
  labelClass: string;
  inputClass: string;
  cityName: string;
  districtName: string;
  cityDefault?: string;
  districtDefault?: string;
  field: (name: string) => object;
  error: (name: string) => ReactNode;
}) {
  const [city, setCity] = useState(cityDefault);
  return (
    <>
      <label className={labelClass}>
        Şehir
        {error(cityName)}
        <CitySelect
          fieldProps={field(cityName)}
          name={cityName}
          required
          defaultValue={cityDefault}
          className={inputClass}
          onValueChange={setCity}
        />
      </label>
      <label className={labelClass}>
        İlçe
        {error(districtName)}
        <DistrictSelect
          city={city}
          fieldProps={field(districtName)}
          name={districtName}
          required
          defaultValue={districtDefault}
          className={inputClass}
        />
      </label>
    </>
  );
}
