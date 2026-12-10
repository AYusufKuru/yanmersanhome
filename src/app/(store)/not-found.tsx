import Link from "next/link";

export default function StoreNotFound() {
  return (
    <section className="mx-auto w-full max-w-xl px-4 py-12 sm:px-6 sm:py-20">
      <div className="surface-panel rounded-3xl border border-line flex flex-col items-start p-6 sm:p-10">
        <h1 className="font-display text-4xl text-espresso">
          Sayfa bulunamadı
        </h1>
        <p className="mt-4 text-base leading-7 text-muted">
          Aradığınız sayfa yok. Vitrinden devam edebilirsiniz.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex h-12 items-center rounded-full bg-coffee px-6 text-sm text-background"
        >
          Ana sayfa
        </Link>
      </div>
    </section>
  );
}
