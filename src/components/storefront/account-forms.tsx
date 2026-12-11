"use client";

import { type ReactNode, useActionState, useEffect, useState } from "react";
import Link from "next/link";
import {
  changePassword,
  createAddress,
  loginCustomer,
  lookupGuestOrder,
  registerCustomer,
  requestPasswordReset,
  resetPassword,
  updateProfile,
  type AccountState,
} from "@/app/(store)/hesap/actions";
import {
  invalidClass,
  useFieldErrors,
} from "@/components/storefront/use-field-errors";
import { CityDistrictFields } from "@/components/storefront/city-select";

const inputClass = `mt-2 h-12 w-full rounded-2xl border border-line bg-card px-4 text-base text-espresso outline-none ${invalidClass}`;

const buttonClass =
  "inline-flex h-12 items-center justify-center rounded-full bg-coffee px-5 text-sm text-background disabled:opacity-60";

function EyeOpenIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path
        d="M2.5 12S6.2 6.8 12 6.8 21.5 12 21.5 12 17.8 17.2 12 17.2 2.5 12 2.5 12Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle
        cx="12"
        cy="12"
        r="2.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function EyeClosedIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path
        d="M3.5 10.2c2.1 2.8 5 4.3 8.5 4.3s6.4-1.5 8.5-4.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M8.2 13.4 6.8 16.2M12 14.6v3M15.8 13.4l1.4 2.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

// Mirrors passwordSchema: 8-72 characters with a letter and a digit.
const newPasswordRule = {
  minLength: 8,
  maxLength: 72,
  pattern: "(?=.*[A-Za-z])(?=.*[0-9]).{8,72}",
};

function PasswordField({
  label,
  name,
  autoComplete,
  error,
  fieldProps,
  strength,
}: {
  label: string;
  name: string;
  autoComplete: string;
  error?: ReactNode;
  fieldProps?: object;
  /** New-password fields: the strength rule, with its hint where the page
   * does not state it already. */
  strength?: "rule" | "rule-hint";
}) {
  const [visible, setVisible] = useState(false);
  const [filled, setFilled] = useState(false);

  return (
    <label className="min-w-0 text-sm text-espresso">
      {label}
      {strength === "rule-hint" ? (
        <span className="block text-xs text-muted">
          En az 8 karakter, bir harf ve bir rakam.
        </span>
      ) : null}
      {error}
      <span className="relative mt-2 block">
        <input
          {...fieldProps}
          {...(strength ? newPasswordRule : {})}
          name={name}
          type={visible ? "text" : "password"}
          required
          autoComplete={autoComplete}
          onChange={(event) => {
            const hasValue = event.target.value.length > 0;
            setFilled(hasValue);
            if (!hasValue) {
              setVisible(false);
            }
          }}
          className={`h-12 w-full rounded-2xl border border-line bg-card pl-4 text-base text-espresso outline-none ${invalidClass} ${filled ? "pr-11" : "pr-4"}`}
        />
        {filled ? (
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? "Şifreyi gizle" : "Şifreyi göster"}
            aria-pressed={visible}
            className="absolute top-1/2 right-1 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-coffee/45"
          >
            {visible ? <EyeOpenIcon /> : <EyeClosedIcon />}
          </button>
        ) : null}
      </span>
    </label>
  );
}

function Alert({ state }: { state: AccountState }) {
  if (state.error) {
    return (
      <p role="alert" className="text-sm text-danger">
        {state.error}
      </p>
    );
  }
  if (state.saved) {
    return <p className="text-sm text-success">Kaydedildi.</p>;
  }
  return null;
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerCustomer, {});
  const { formProps, field, error } = useFieldErrors(state.fieldErrors);

  return (
    <form action={action} {...formProps} className="mt-4 grid gap-4">
      <Alert state={state} />
      <label className="text-sm text-espresso">
        Ad soyad
        {error("name")}
        <input
          {...field("name")}
          minLength={2}
          maxLength={80}
          name="name"
          required
          autoComplete="name"
          className={inputClass}
        />
      </label>
      <label className="text-sm text-espresso">
        E-posta
        {error("email")}
        <input
          {...field("email")}
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state.email ?? ""}
          className={inputClass}
        />
      </label>
      <label className="text-sm text-espresso">
        Telefon
        {error("phone")}
        <input
          {...field("phone")}
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="İsteğe bağlı"
          className={inputClass}
        />
      </label>
      <div className="grid grid-cols-2 items-end gap-3">
        <PasswordField
          error={error("password")}
          fieldProps={field("password")}
          strength="rule"
          label="Şifre"
          name="password"
          autoComplete="new-password"
        />
        <PasswordField
          error={error("confirmPassword")}
          fieldProps={field("confirmPassword")}
          label="Şifre tekrar"
          name="confirmPassword"
          autoComplete="new-password"
        />
      </div>
      <p className="text-sm leading-6 text-muted">
        Üyelikte verdiğiniz kişisel veriler{" "}
        <Link href="/kvkk" className="text-coffee underline">
          KVKK aydınlatma metnine
        </Link>{" "}
        göre işlenir.
      </p>
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Oluşturuluyor" : "Hesap oluştur"}
      </button>
    </form>
  );
}

export function CustomerLoginForm({
  backToCheckout = false,
}: {
  /** Signed in from checkout: return there instead of the account page. */
  backToCheckout?: boolean;
} = {}) {
  const [state, action, pending] = useActionState(loginCustomer, {});
  const { formProps, field, error } = useFieldErrors(state.fieldErrors);

  return (
    <form action={action} {...formProps} className="mt-4 grid gap-4">
      {backToCheckout ? (
        <input type="hidden" name="sonra" value="odeme" />
      ) : null}
      <Alert state={state} />
      <label className="text-sm text-espresso">
        E-posta
        {error("email")}
        <input
          {...field("email")}
          name="email"
          type="email"
          required
          autoComplete="username"
          defaultValue={state.email ?? ""}
          className={inputClass}
        />
      </label>
      <PasswordField
        error={error("password")}
        fieldProps={field("password")}
        label="Şifre"
        name="password"
        autoComplete="current-password"
      />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Giriliyor" : "Giriş yap"}
      </button>
      <Link href="/hesap/sifre" className="text-sm text-coffee">
        Şifremi unuttum
      </Link>
    </form>
  );
}

export function PasswordResetRequestForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, {});
  const { formProps, field, error } = useFieldErrors(state.fieldErrors);

  return (
    <form action={action} {...formProps} className="mt-4 grid gap-4">
      {state.sent ? (
        <p className="text-sm text-success">
          Bu adres kayıtlıysa sıfırlama bağlantısı gönderildi.
        </p>
      ) : (
        <Alert state={state} />
      )}
      <label className="text-sm text-espresso">
        E-posta
        {error("email")}
        <input
          {...field("email")}
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state.email ?? ""}
          className={inputClass}
        />
      </label>
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Gönderiliyor" : "Bağlantı gönder"}
      </button>
    </form>
  );
}

export function PasswordResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword, {});
  const { formProps, field, error } = useFieldErrors(state.fieldErrors);

  return (
    <form action={action} {...formProps} className="mt-4 grid gap-4">
      <Alert state={state} />
      <input type="hidden" name="token" value={token} />
      <PasswordField
        error={error("password")}
        fieldProps={field("password")}
        strength="rule"
        label="Yeni şifre"
        name="password"
        autoComplete="new-password"
      />
      <PasswordField
        error={error("confirmPassword")}
        fieldProps={field("confirmPassword")}
        label="Yeni şifre, yeniden"
        name="confirmPassword"
        autoComplete="new-password"
      />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Kaydediliyor" : "Şifreyi yenile"}
      </button>
    </form>
  );
}

export function GuestLookupForm({ compact = false }: { compact?: boolean }) {
  // Full page load on purpose: the order URL holds a secret token and must not
  // be seen by analytics that may already be loaded on this page.
  const [state, action, pending] = useActionState(
    async (previous: AccountState, formData: FormData) => {
      const next = await lookupGuestOrder(previous, formData);
      if (next.redirectTo) {
        window.location.assign(next.redirectTo);
      }
      return next;
    },
    {},
  );
  const { formProps, field, error } = useFieldErrors(state.fieldErrors);
  const fieldClass = compact
    ? `mt-1.5 h-10 w-full rounded-2xl border border-line bg-card px-4 text-base text-espresso outline-none ${invalidClass}`
    : inputClass;

  return (
    <form
      action={action}
      {...formProps}
      className={compact ? "mt-3 grid gap-3 sm:grid-cols-2" : "mt-4 grid gap-4"}
    >
      <Alert state={state} />
      <label className="text-sm text-espresso">
        Sipariş numarası
        {error("number")}
        <input
          {...field("number")}
          pattern="[Yy][Mm]-[0-9A-Fa-f]{8}"
          name="number"
          required
          autoComplete="off"
          placeholder="YM-00000000"
          className={fieldClass}
        />
      </label>
      <label className="text-sm text-espresso">
        E-posta
        {error("email")}
        <input
          {...field("email")}
          name="email"
          type="email"
          required
          autoComplete="email"
          className={fieldClass}
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className={
          compact ? `${buttonClass} col-span-full w-full` : buttonClass
        }
      >
        {pending ? "Aranıyor" : "Siparişi aç"}
      </button>
    </form>
  );
}

export function ProfileForm({ name, phone }: { name: string; phone: string }) {
  const [state, action, pending] = useActionState(updateProfile, {});
  const { formProps, field, error } = useFieldErrors(state.fieldErrors);

  return (
    <form action={action} {...formProps} className="grid gap-4">
      <Alert state={state} />
      <label className="text-sm text-espresso">
        Ad soyad
        {error("name")}
        <input
          {...field("name")}
          minLength={2}
          maxLength={80}
          name="name"
          required
          defaultValue={name}
          autoComplete="name"
          className={inputClass}
        />
      </label>
      <label className="text-sm text-espresso">
        Telefon
        {error("phone")}
        <input
          {...field("phone")}
          name="phone"
          type="tel"
          defaultValue={phone}
          autoComplete="tel"
          className={inputClass}
        />
      </label>
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Kaydediliyor" : "Profili kaydet"}
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, {});
  const { formProps, field, error } = useFieldErrors(state.fieldErrors);

  return (
    <form action={action} {...formProps} className="grid gap-4">
      <Alert state={state} />
      <PasswordField
        error={error("currentPassword")}
        fieldProps={field("currentPassword")}
        label="Mevcut şifre"
        name="currentPassword"
        autoComplete="current-password"
      />
      <PasswordField
        error={error("nextPassword")}
        fieldProps={field("nextPassword")}
        strength="rule-hint"
        label="Yeni şifre"
        name="nextPassword"
        autoComplete="new-password"
      />
      <PasswordField
        error={error("confirmPassword")}
        fieldProps={field("confirmPassword")}
        label="Yeni şifre, yeniden"
        name="confirmPassword"
        autoComplete="new-password"
      />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Kaydediliyor" : "Şifreyi değiştir"}
      </button>
    </form>
  );
}

export type EditableAddress = {
  id: string;
  label: string | null;
  fullName: string;
  phone: string;
  city: string;
  district: string;
  line: string;
  postalCode: string | null;
};

export function AddressForm({
  address,
  onSaved,
}: { address?: EditableAddress; onSaved?: () => void } = {}) {
  const [state, action, pending] = useActionState(createAddress, {});
  const { formProps, field, error } = useFieldErrors(state.fieldErrors);

  // Lets a modal close itself once the address is stored.
  useEffect(() => {
    if (state.saved) {
      onSaved?.();
    }
  }, [state, onSaved]);

  return (
    <form action={action} {...formProps} className="grid gap-4">
      {address ? <input type="hidden" name="id" value={address.id} /> : null}
      <Alert state={state} />
      <label className="text-sm text-espresso">
        Adres adı <span className="text-espresso/60">(isteğe bağlı)</span>
        {error("label")}
        <input
          {...field("label")}
          maxLength={40}
          name="label"
          placeholder="Örn. Ev, İş"
          defaultValue={address?.label ?? ""}
          className={inputClass}
        />
      </label>
      <label className="text-sm text-espresso">
        Ad soyad
        {error("fullName")}
        <input
          {...field("fullName")}
          minLength={2}
          maxLength={80}
          name="fullName"
          required
          autoComplete="name"
          defaultValue={address?.fullName}
          className={inputClass}
        />
      </label>
      <label className="text-sm text-espresso">
        Telefon
        {error("phone")}
        <input
          {...field("phone")}
          name="phone"
          type="tel"
          required
          autoComplete="tel"
          defaultValue={address?.phone}
          className={inputClass}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <CityDistrictFields
          labelClass="text-sm text-espresso"
          inputClass={inputClass}
          cityName="city"
          districtName="district"
          cityDefault={address?.city}
          districtDefault={address?.district}
          field={field}
          error={error}
        />
      </div>
      <label className="text-sm text-espresso">
        Açık adres
        {error("line")}
        <textarea
          {...field("line")}
          minLength={5}
          maxLength={300}
          name="line"
          required
          defaultValue={address?.line}
          className={`mt-2 min-h-24 w-full rounded-2xl border border-line bg-card px-4 py-3 text-base text-espresso outline-none ${invalidClass}`}
        />
      </label>
      <label className="text-sm text-espresso">
        Posta kodu
        {error("postalCode")}
        <input
          {...field("postalCode")}
          pattern="[0-9]{5}"
          name="postalCode"
          inputMode="numeric"
          defaultValue={address?.postalCode ?? ""}
          className={inputClass}
        />
      </label>
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending
          ? "Kaydediliyor"
          : address
            ? "Değişiklikleri kaydet"
            : "Adresi kaydet"}
      </button>
    </form>
  );
}
