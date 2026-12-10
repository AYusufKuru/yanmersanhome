import {
  GuaranteeIcon,
  PackageIcon,
  ShieldIcon,
  ShippingIcon,
} from "@/components/storefront/icons";
import { formatPrice } from "@/lib/format";
import { getSellerProfile } from "@/lib/legal-identity";

export async function Assurance() {
  // Shipping claim follows site settings, never a fixed promise.
  const { shippingFee, freeShippingLimit } = await getSellerProfile();
  const shipping =
    shippingFee <= 0
      ? "Ücretsiz kargo"
      : freeShippingLimit
        ? `${formatPrice(freeShippingLimit)} üzeri ücretsiz kargo`
        : "Türkiye içi kargo";
  const points = [
    { title: "SSL ile güvenli ödeme", Icon: ShieldIcon },
    { title: shipping, Icon: ShippingIcon },
    // Custom-size and personalised goods have no right of withdrawal.
    { title: "Hazır ürünlerde 14 gün cayma hakkı", Icon: GuaranteeIcon },
    { title: "Özenli paket", Icon: PackageIcon },
  ];

  return (
    <section className="border-y border-line bg-card" aria-label="Güvence">
      <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-x-3 gap-y-2 px-4 py-3 sm:flex sm:flex-nowrap sm:items-center sm:justify-between sm:gap-6 sm:px-6">
        {points.map((point) => (
          <li
            key={point.title}
            className="flex min-w-0 items-center gap-1 text-espresso sm:gap-2"
          >
            <point.Icon className="h-3.5 w-3.5 shrink-0 text-coffee sm:h-5 sm:w-5" />
            <span className="text-[10px] leading-tight tracking-[0.06em] uppercase sm:text-xs sm:tracking-[0.14em] sm:whitespace-nowrap">
              {point.title}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
