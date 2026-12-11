import { redirect } from "next/navigation";
import type { Metadata } from "next";
import {
  CustomerLoginForm,
  GuestLookupForm,
  PasswordForm,
  ProfileForm,
  RegisterForm,
} from "@/components/storefront/account-forms";
import {
  AccountTabs,
  type AccountTab,
} from "@/components/storefront/account-tabs";
import { GuestGate, type GuestTab } from "@/components/storefront/guest-gate";
import { AccountOrders } from "@/components/storefront/account-orders";
import { AddressBook } from "@/components/storefront/address-book";
import { getCustomer, listAddresses } from "@/lib/account";
import { prisma } from "@/lib/db";
import { formatDate, formatPersonName } from "@/lib/format";
import { customerStatusLabel } from "@/lib/order-status";
import { shownProvider } from "@/lib/payments/providers";

export const metadata: Metadata = { title: "Hesap" };
export const instant = false;

type AccountPageProps = {
  searchParams: Promise<{
    bolum?: string | string[];
    sonra?: string | string[];
  }>;
};

function accountTab(value: string | string[] | undefined): AccountTab {
  const tab = Array.isArray(value) ? value[0] : value;
  if (tab === "adresler" || tab === "profil") {
    return tab;
  }
  return "siparisler";
}

function guestTab(value: string | string[] | undefined): GuestTab {
  const tab = Array.isArray(value) ? value[0] : value;
  // Sign-in is the default tab; old ?bolum=giris links still land on it.
  if (tab === "misafir" || tab === "kayit") {
    return tab;
  }
  return "giris";
}

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const { bolum, sonra } = await searchParams;
  const customer = await getCustomer();
  const fromCheckout = sonra === "odeme";
  if (customer && fromCheckout) {
    redirect("/odeme");
  }
  const orders = customer
    ? await prisma.order.findMany({
        // Only real orders: a checkout whose payment never went through is
        // not listed (unpaid, or closed without a successful payment).
        where: {
          userId: customer.id,
          status: { not: "PENDING" },
          NOT: {
            status: "CANCELLED",
            payment: { isNot: { status: "SUCCEEDED" } },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          number: true,
          status: true,
          total: true,
          createdAt: true,
          payment: { select: { provider: true } },
          items: {
            select: {
              productName: true,
              quantity: true,
              product: {
                select: {
                  images: {
                    orderBy: { sortOrder: "asc" },
                    take: 1,
                    select: { url: true, alt: true },
                  },
                },
              },
            },
          },
        },
      })
    : [];
  const addresses = customer ? await listAddresses(customer.id) : [];

  return (
    <section className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="surface-panel rounded-[2rem] px-6 py-6 sm:px-8 sm:py-7">
        <p className="text-sm tracking-[0.18em] text-coffee uppercase">Hesap</p>
        {customer ? (
          <>
            <h1 className="font-display mt-3 text-2xl text-espresso sm:text-3xl">
              Merhaba,{" "}
              <span className="text-coffee">
                {formatPersonName(customer.name)}
              </span>
            </h1>
            <AccountTabs
              tab={accountTab(bolum)}
              orders={
                <AccountOrders
                  orders={orders.map((order) => ({
                    id: order.id,
                    number: order.number,
                    status: order.status,
                    statusLabel: customerStatusLabel(
                      order.status,
                      shownProvider(order.payment?.provider),
                    ),
                    total: order.total,
                    date: formatDate(order.createdAt),
                    items: order.items.map((item) => ({
                      name: item.productName,
                      quantity: item.quantity,
                      image: item.product?.images[0]?.url ?? null,
                      imageAlt:
                        item.product?.images[0]?.alt || item.productName,
                    })),
                  }))}
                />
              }
              addresses={
                <AddressBook
                  addresses={addresses.map((address) => ({
                    id: address.id,
                    label: address.label,
                    fullName: address.fullName,
                    phone: address.phone,
                    city: address.city,
                    district: address.district,
                    line: address.line,
                    postalCode: address.postalCode,
                  }))}
                />
              }
              profile={
                <>
                  <h2 className="font-display text-xl text-espresso">Profil</h2>
                  <p className="mt-3 text-sm text-espresso/75">
                    {customer.email}
                  </p>
                  <div className="mt-4">
                    <ProfileForm
                      name={customer.name}
                      phone={customer.phone ?? ""}
                    />
                  </div>
                  <h3 className="font-display mt-8 text-lg text-espresso">
                    Şifre
                  </h3>
                  <div className="mt-3">
                    <PasswordForm />
                  </div>
                </>
              }
            />
          </>
        ) : (
          <>
            <GuestGate
              tab={guestTab(bolum)}
              guest={
                <>
                  <h1 className="font-display text-2xl text-espresso">
                    Misafir girişi
                  </h1>
                  <p className="mt-2 text-base leading-6 text-espresso/80">
                    Sipariş numarası ve siparişte yazılan e-posta birlikte
                    gerekir.
                  </p>
                  <GuestLookupForm compact />
                </>
              }
              login={
                <>
                  <h1 className="font-display text-2xl text-espresso">
                    Giriş yap
                  </h1>
                  {fromCheckout ? (
                    <p className="mt-2 text-sm text-espresso/80">
                      Giriş yaptıktan sonra siparişinize kaldığınız yerden devam
                      edersiniz.
                    </p>
                  ) : null}
                  <CustomerLoginForm backToCheckout={fromCheckout} />
                </>
              }
              register={
                <>
                  <h1 className="font-display text-2xl text-espresso">
                    Hesap oluştur
                  </h1>
                  <p className="mt-2 text-base leading-6 text-espresso/80">
                    Şifre en az 8 karakter olmalı, bir harf ve bir rakam
                    içermeli.
                  </p>
                  <RegisterForm />
                </>
              }
            />
          </>
        )}
      </div>
    </section>
  );
}
