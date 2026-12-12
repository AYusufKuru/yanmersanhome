import type { Metadata } from "next";
import Link from "next/link";
import { FilterTabs, PageHeader, Panel } from "@/components/admin/admin-ui";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { ReviewImportForm } from "@/components/admin/review-import-form";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import {
  answerQuestionAsStore,
  deleteAnswer,
  deleteQuestion,
  deleteReview,
} from "./actions";

export const metadata: Metadata = { title: "Yorumlar ve sorular" };
export const instant = false;

const notices: Record<string, string> = {
  silindi: "Silindi.",
  cevaplandi: "Cevap yayımlandı.",
};
const errors: Record<string, string> = {
  gecersiz: "Kayıt bulunamadı.",
  cevap: "Cevap 2 ile 800 karakter arasında olmalı.",
};

type ReviewsPageProps = {
  searchParams: Promise<{ sekme?: string; bildirim?: string; hata?: string }>;
};

export default async function AdminFeedbackPage({
  searchParams,
}: ReviewsPageProps) {
  await requireAdmin();
  const params = await searchParams;
  const tab = params.sekme === "sorular" ? "sorular" : "";

  const [reviewCount, questionCount, openCount] = await Promise.all([
    prisma.review.count(),
    prisma.productQuestion.count(),
    prisma.productQuestion.count({
      where: { answers: { none: { user: { role: "ADMIN" } } } },
    }),
  ]);

  const product = { select: { name: true, slug: true } } as const;
  const author = { select: { name: true, email: true } } as const;

  const reviews =
    tab === ""
      ? await prisma.review.findMany({
          orderBy: { createdAt: "desc" },
          take: 100,
          select: {
            id: true,
            rating: true,
            body: true,
            createdAt: true,
            authorName: true,
            source: true,
            product,
            user: author,
          },
        })
      : [];
  const products =
    tab === ""
      ? await prisma.product.findMany({
          where: { status: { not: "ARCHIVED" } },
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        })
      : [];
  const questions =
    tab === "sorular"
      ? await prisma.productQuestion.findMany({
          orderBy: { createdAt: "desc" },
          take: 100,
          select: {
            id: true,
            body: true,
            createdAt: true,
            product,
            user: author,
            answers: {
              orderBy: { createdAt: "asc" },
              select: {
                id: true,
                body: true,
                createdAt: true,
                user: { select: { name: true, role: true } },
              },
            },
          },
        })
      : [];

  const notice = params.bildirim ? notices[params.bildirim] : undefined;
  const error = params.hata ? errors[params.hata] : undefined;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Yorumlar ve sorular"
        description="Yalnızca ürünü satın alan üyeler yorum yazabilir; başka platformlardaki yorumlarınızı aşağıdan elle ekleyebilirsiniz. Uygunsuz içeriği silin; soruları buradan cevaplayın."
      />
      <FilterTabs
        label="Tür"
        current={tab}
        hrefFor={(id) =>
          id ? `/admin/yorumlar?sekme=${id}` : "/admin/yorumlar"
        }
        items={[
          { id: "", label: "Yorumlar", count: reviewCount },
          {
            id: "sorular",
            label: `Sorular${openCount ? ` · ${openCount} cevapsız` : ""}`,
            count: questionCount,
          },
        ]}
      />
      {notice ? (
        <p role="status" className="mt-4 text-sm text-espresso">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-4 text-sm text-danger">
          {error}
        </p>
      ) : null}

      {tab === "" ? (
        <div className="mt-4">
          <Panel title="Başka platformdan yorum ekle">
            <ReviewImportForm products={products} />
          </Panel>
        </div>
      ) : null}

      {tab === "" ? (
        reviews.length === 0 ? (
          <Empty text="Henüz yorum yok." />
        ) : (
          <ul className="mt-4 space-y-3">
            {reviews.map((review) => (
              <li key={review.id}>
                <Panel>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <ProductLink product={review.product} />
                      <p className="mt-0.5 text-xs text-muted">
                        {review.user
                          ? `${review.user.name} · ${review.user.email}`
                          : `${review.authorName ?? ""} · elle eklendi${review.source ? ` (${review.source})` : ""}`}{" "}
                        · {formatDate(review.createdAt)} ·{" "}
                        <span aria-label={`${review.rating} yıldız`}>
                          {"★".repeat(review.rating)}
                          {"☆".repeat(5 - review.rating)}
                        </span>
                      </p>
                    </div>
                    <ConfirmDelete
                      action={deleteReview}
                      id={review.id}
                      title="Yorum silinsin mi?"
                      text="Yorum ürün sayfasından kalıcı olarak kalkar."
                    />
                  </div>
                  <p className="mt-3 text-sm leading-6 whitespace-pre-line text-espresso">
                    {review.body}
                  </p>
                </Panel>
              </li>
            ))}
          </ul>
        )
      ) : questions.length === 0 ? (
        <Empty text="Henüz soru yok." />
      ) : (
        <ul className="mt-4 space-y-3">
          {questions.map((question) => {
            const answered = question.answers.some(
              (answer) => answer.user.role === "ADMIN",
            );
            return (
              <li key={question.id}>
                <Panel>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <ProductLink product={question.product} />
                      <p className="mt-0.5 text-xs text-muted">
                        {question.user.name} · {question.user.email} ·{" "}
                        {formatDate(question.createdAt)}
                        {answered ? "" : " · cevap bekliyor"}
                      </p>
                    </div>
                    <ConfirmDelete
                      action={deleteQuestion}
                      id={question.id}
                      title="Soru silinsin mi?"
                      text="Soru ve altındaki tüm cevaplar kalıcı olarak kalkar."
                    />
                  </div>
                  <p className="mt-3 text-sm leading-6 whitespace-pre-line text-espresso">
                    {question.body}
                  </p>
                  {question.answers.length > 0 ? (
                    <ul className="mt-3 space-y-2 border-l border-line pl-4">
                      {question.answers.map((answer) => (
                        <li
                          key={answer.id}
                          className="flex flex-wrap items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs text-muted">
                              {answer.user.role === "ADMIN"
                                ? "Mağaza"
                                : answer.user.name}{" "}
                              · {formatDate(answer.createdAt)}
                            </p>
                            <p className="mt-0.5 text-sm leading-6 whitespace-pre-line text-espresso/85">
                              {answer.body}
                            </p>
                          </div>
                          <ConfirmDelete
                            action={deleteAnswer}
                            id={answer.id}
                            title="Cevap silinsin mi?"
                            text="Cevap ve ona yazılan yanıtlar kalıcı olarak kalkar."
                          />
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <form
                    action={answerQuestionAsStore}
                    className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end"
                  >
                    <input
                      type="hidden"
                      name="questionId"
                      value={question.id}
                    />
                    <label className="flex-1 text-sm text-espresso">
                      <span className="sr-only">Cevap</span>
                      <textarea
                        name="body"
                        required
                        minLength={2}
                        maxLength={800}
                        placeholder="Mağaza olarak cevap yazın"
                        className="min-h-20 w-full rounded-lg border border-line bg-card px-3 py-2 text-base text-espresso outline-none focus:border-coffee focus:ring-2 focus:ring-coffee/15 sm:text-sm"
                      />
                    </label>
                    <button
                      type="submit"
                      className="inline-flex h-10 items-center justify-center rounded-lg bg-espresso px-4 text-sm font-medium text-background hover:bg-coffee"
                    >
                      Cevapla
                    </button>
                  </form>
                </Panel>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ProductLink({ product }: { product: { name: string; slug: string } }) {
  return (
    <Link
      href={`/urun/${product.slug}`}
      className="text-sm font-medium text-espresso hover:text-coffee"
    >
      {product.name}
    </Link>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <p className="mt-6 rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
      {text}
    </p>
  );
}
