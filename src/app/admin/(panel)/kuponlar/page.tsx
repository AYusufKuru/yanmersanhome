import type { Metadata } from "next";
import { CouponForm } from "@/components/admin/coupon-form";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { Panel } from "@/components/admin/admin-ui";
import { deleteCoupon, setCouponActive } from "./actions";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Kuponlar" };
export const instant = false;

function money(value: { toString(): string }) {
  return Number(value.toString()).toLocaleString("tr-TR", {
    style: "currency",
    currency: "TRY",
  });
}

type CouponsPageProps = {
  searchParams: Promise<{ hata?: string }>;
};

export default async function CouponsPage({ searchParams }: CouponsPageProps) {
  await requireAdmin();
  const { hata } = await searchParams;
  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      code: true,
      type: true,
      amount: true,
      minSubtotal: true,
      active: true,
      usageLimit: true,
      _count: { select: { usages: true } },
    },
  });

  return (
    <section className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-6 sm:py-8 sm:px-6 lg:grid-cols-2">
      <div>
        <h1 className="font-display text-3xl text-espresso">Kuponlar</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          İndirim sepet tutarı üzerinden sunucuda hesaplanır.
        </p>
        {hata === "kullanilmis" ? (
          <p role="alert" className="mt-4 text-sm text-danger">
            Kullanılmış kupon silinemez. Pasifleştirin.
          </p>
        ) : null}
        {coupons.length === 0 ? (
          <p className="mt-8 text-base text-muted">Henüz kupon yok.</p>
        ) : (
          <ul className="mt-8 flex flex-col gap-3">
            {coupons.map((coupon) => (
              <li
                key={coupon.id}
                className="rounded-xl border border-line bg-card px-4 py-3"
              >
                <p className="text-base text-espresso">{coupon.code}</p>
                <p className="mt-1 text-sm text-muted">
                  {coupon.type === "PERCENT"
                    ? `%${Number(coupon.amount.toString())}`
                    : money(coupon.amount)}
                  {coupon.minSubtotal
                    ? ` · en az ${money(coupon.minSubtotal)}`
                    : ""}
                  {coupon.usageLimit !== null
                    ? ` · ${coupon._count.usages}/${coupon.usageLimit}`
                    : ""}
                  {coupon.active ? "" : " · pasif"}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <form action={setCouponActive}>
                    <input type="hidden" name="id" value={coupon.id} />
                    <input
                      type="hidden"
                      name="active"
                      value={coupon.active ? "false" : "true"}
                    />
                    <button
                      type="submit"
                      className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-sm text-espresso"
                    >
                      {coupon.active ? "Pasifleştir" : "Aktifleştir"}
                    </button>
                  </form>
                  <ConfirmDelete
                    action={deleteCoupon}
                    id={coupon.id}
                    title="Kupon silinsin mi?"
                    text="Kupon kalıcı olarak silinir. Kullanılmış bir kupon silinmez; onu pasifleştirin."
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Panel title="Yeni kupon" className="self-start">
        <CouponForm />
      </Panel>
    </section>
  );
}
