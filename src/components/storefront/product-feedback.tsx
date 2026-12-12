"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ReviewPhotos } from "@/components/storefront/review-photos";
import {
  AnswerForm,
  OwnQuestion,
  QuestionForm,
  ReviewForm,
} from "@/components/storefront/feedback-forms";
import { formatRating, StarRow } from "@/components/storefront/rating-summary";
import type { RatingCounts } from "@/lib/feedback";
import { formatPersonName } from "@/lib/format";

type Author = { name: string };

export type ProductReview = {
  id: string;
  rating: number;
  body: string;
  createdAt: Date;
  user: Author;
  /** Platform a copied-in review came from; null for member reviews. */
  source?: string | null;
  /** The customer's own photos. */
  images?: string[];
};

export type ProductQuestionItem = {
  id: string;
  body: string;
  createdAt: Date;
  mine: boolean;
  user: Author;
  answers: {
    id: string;
    body: string;
    createdAt: Date;
    fromAdmin: boolean;
    user: Author;
    replies: {
      id: string;
      body: string;
      createdAt: Date;
      user: Author;
    }[];
  }[];
};

function day(value: Date) {
  return new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" }).format(value);
}

function MemberPrompt({ text }: { text: string }) {
  return (
    <p className="mt-4 text-base text-espresso/80">
      {text}{" "}
      <Link href="/hesap?bolum=giris" className="text-coffee underline">
        Üye girişi
      </Link>
    </p>
  );
}

export type ProductFact = {
  label: string;
  value: string;
};

function ReviewCard({ review }: { review: ProductReview }) {
  const name = formatPersonName(review.user.name);
  const initial = name.charAt(0).toLocaleUpperCase("tr-TR");
  return (
    <article className="rounded-xl bg-[#f4efe8] p-2.5 lg:rounded-2xl lg:p-4">
      <div className="flex items-start justify-between gap-2 lg:gap-3">
        <div className="flex min-w-0 items-start gap-2 lg:gap-3">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-xs font-medium text-[#3f2e27] lg:h-9 lg:w-9 lg:text-sm">
            {initial || "?"}
          </span>
          <div className="min-w-0">
            {/* No "verified buyer" mark: reviews do not require a purchase. */}
            <p className="text-sm font-semibold text-[#3f2e27]">{name}</p>
            {review.source ? (
              <p className="text-xs text-[#8a7b70]">
                {review.source} üzerinden
              </p>
            ) : null}
          </div>
        </div>
        <p className="shrink-0 text-xs text-[#8a7b70]">
          {day(review.createdAt)}
        </p>
      </div>
      <div className="mt-2">
        <StarRow value={review.rating} tone="gold" />
      </div>
      <p className="mt-2 text-sm leading-6 whitespace-pre-line text-[#3f2e27]">
        {review.body}
      </p>
      {review.images && review.images.length > 0 ? (
        <ReviewPhotos images={review.images} name={name} />
      ) : null}
    </article>
  );
}

export function ProductFeedback({
  slug,
  signedIn,
  isAdmin,
  ownReview,
  reviews,
  questions,
  reviewCount,
  questionCount,
  ratingAverage,
  counts,
}: {
  slug: string;
  signedIn: boolean;
  isAdmin: boolean;
  ownReview: { rating: number; body: string } | null;
  reviews: ProductReview[];
  questions: ProductQuestionItem[];
  reviewCount: number;
  questionCount: number;
  ratingAverage: number | null;
  counts: RatingCounts;
}) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const score =
    ratingAverage !== null && reviewCount > 0
      ? formatRating(ratingAverage)
      : "0,0";
  const current = reviews[index] ?? null;

  useEffect(() => {
    function sync() {
      const hash = window.location.hash;
      if (hash === "#degerlendirmeler" || hash === "#soru-cevap") {
        setOpen(true);
      }
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  function showAll() {
    setOpen(true);
    history.pushState(null, "", "#degerlendirmeler");
  }

  function showLess() {
    setOpen(false);
    history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search,
    );
    document
      .getElementById("degerlendirmeler")
      ?.scrollIntoView({ block: "start" });
  }

  return (
    <section
      id="degerlendirmeler"
      className="mt-8 scroll-mt-28 border-t border-[#eadfd3] pt-5 lg:mt-12 lg:pt-8"
    >
      <h2 className="text-lg font-bold text-[#3f2e27] lg:text-2xl">
        Müşteri Yorumları
      </h2>
      {reviewCount === 0 ? (
        // No reviews yet: one inviting line instead of a big "0,0" with empty
        // bars, which reads as "nobody bought this".
        <div className="mt-3 lg:mt-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#f4efe8] px-4 py-3">
            <p className="text-sm text-[#3f2e27]">
              Bu ürünü ilk siz değerlendirin.
            </p>
            {!open ? (
              <button
                type="button"
                onClick={showAll}
                className="text-sm font-medium text-[#5c4336] underline-offset-4 hover:underline"
              >
                Yorum yaz →
              </button>
            ) : null}
          </div>
          {open ? (
            signedIn ? (
              <ReviewForm
                key={`${ownReview?.rating ?? 0}-${ownReview?.body ?? ""}`}
                slug={slug}
                initialRating={ownReview?.rating ?? 0}
                initialBody={ownReview?.body ?? ""}
                editing={ownReview !== null}
              />
            ) : (
              <MemberPrompt text="Yorum ve puan için üye girişi gerekli." />
            )
          ) : null}
        </div>
      ) : (
        <div
          className={`mt-4 grid items-start gap-3 lg:mt-6 lg:grid-cols-2 lg:gap-8 ${open ? "grid-cols-1 gap-y-6" : "grid-cols-2"}`}
        >
          <div>
            <p className="text-2xl font-bold tracking-tight text-[#3f2e27] lg:text-4xl">
              {score}
            </p>
            <div className="mt-2">
              <StarRow
                value={reviewCount > 0 ? (ratingAverage ?? 0) : 0}
                size="md"
                tone="gold"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#8a7b70] lg:text-sm">
              ({reviewCount} Değerlendirme)
            </p>
            <ul className="mt-5 space-y-2">
              {([5, 4, 3, 2, 1] as const).map((star) => {
                const share =
                  reviewCount > 0
                    ? Math.round((counts[star] / reviewCount) * 100)
                    : 0;
                return (
                  <li
                    key={star}
                    className="grid grid-cols-[3.1rem_1fr_1.8rem] items-center gap-1.5 text-[10px] text-[#3f2e27] lg:grid-cols-[4.5rem_1fr_2.5rem] lg:gap-3 lg:text-sm"
                  >
                    <span>{star} Yıldız</span>
                    <span className="h-1.5 overflow-hidden rounded-full bg-[#eadfd3]">
                      <span
                        className="block h-full rounded-full bg-[#3a2a22]"
                        style={{ width: `${share}%` }}
                      />
                    </span>
                    <span className="text-right text-[#8a7b70]">%{share}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            <div className="flex items-center justify-between gap-2 text-[11px] lg:gap-3 lg:text-sm">
              <p className="inline-flex items-center gap-1.5 font-medium text-[#3f2e27]">
                <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                  <path
                    d="M4 8.5h16v9H4z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                  <circle
                    cx="12"
                    cy="13"
                    r="2.2"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M9 8.5 10.2 6h3.6L15 8.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                </svg>
                Yorumlar ({reviewCount})
              </p>
              <button
                type="button"
                onClick={open ? showLess : showAll}
                aria-expanded={open}
                aria-controls="tum-yorumlar"
                className="text-[#8a7b70] hover:text-[#3f2e27]"
              >
                {open ? "Daha az göster ↑" : "Tüm Yorumları Gör →"}
              </button>
            </div>
            <div className="mt-3">
              {open ? (
                reviews.length > 0 ? (
                  <div>
                    <div className="relative">
                      {/* A fixed-height scroll box keeps long review lists from
                        stretching the page; tabIndex lets keyboards scroll it. */}
                      <ul
                        id="tum-yorumlar"
                        tabIndex={0}
                        aria-label={`Tüm yorumlar (${reviews.length})`}
                        className="max-h-[26rem] space-y-3 overflow-y-auto overscroll-contain rounded-xl pr-1.5 pb-6 [scrollbar-color:#cdbfb1_transparent] [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-[#3f2e27] focus-visible:outline-none lg:max-h-[34rem]"
                      >
                        {reviews.map((review) => (
                          <li key={review.id}>
                            <ReviewCard review={review} />
                          </li>
                        ))}
                      </ul>
                      {reviews.length > 2 ? (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-background to-transparent"
                        />
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={showLess}
                      className="mt-3 w-full rounded-full border border-[#d9ccbf] py-2 text-xs font-medium text-[#3f2e27] hover:bg-[#f4efe8] lg:text-sm"
                    >
                      Yorumları kapat ↑
                    </button>
                  </div>
                ) : (
                  <p className="rounded-2xl bg-[#f4efe8] p-4 text-sm text-[#8a7b70]">
                    Henüz değerlendirme yok.
                  </p>
                )
              ) : current ? (
                <ReviewCard review={current} />
              ) : (
                <p className="rounded-2xl bg-[#f4efe8] p-4 text-sm text-[#8a7b70]">
                  Henüz değerlendirme yok.
                </p>
              )}
            </div>
            {open ? (
              signedIn ? (
                <ReviewForm
                  key={`${ownReview?.rating ?? 0}-${ownReview?.body ?? ""}`}
                  slug={slug}
                  initialRating={ownReview?.rating ?? 0}
                  initialBody={ownReview?.body ?? ""}
                  editing={ownReview !== null}
                />
              ) : (
                <MemberPrompt text="Yorum ve puan için üye girişi gerekli." />
              )
            ) : null}
            {!open && reviews.length > 1 ? (
              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  aria-label="Önceki yorum"
                  disabled={index === 0}
                  onClick={() => setIndex((value) => Math.max(0, value - 1))}
                  className="grid h-8 w-8 place-items-center rounded-full border border-line text-espresso disabled:opacity-40"
                >
                  ‹
                </button>
                <button
                  type="button"
                  aria-label="Sonraki yorum"
                  disabled={index >= reviews.length - 1}
                  onClick={() =>
                    setIndex((value) => Math.min(reviews.length - 1, value + 1))
                  }
                  className="grid h-8 w-8 place-items-center rounded-full border border-line text-espresso disabled:opacity-40"
                >
                  ›
                </button>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {open ? (
        <div
          id="soru-cevap"
          className="mt-8 scroll-mt-28 border-t border-line pt-6"
        >
          <h3 className="text-lg font-semibold text-espresso">
            Soru-Cevap ({questionCount})
          </h3>
          {signedIn ? (
            <QuestionForm key={questions.length} slug={slug} />
          ) : (
            <MemberPrompt text="Soru sormak için üye girişi gerekli." />
          )}
          {questions.length > 0 ? (
            <ul className="mt-8 space-y-8">
              {questions.map((question) => (
                <li key={question.id} className="border-t border-line pt-6">
                  <p className="text-sm text-muted">
                    {formatPersonName(question.user.name)} ·{" "}
                    {day(question.createdAt)}
                  </p>
                  <p className="mt-2 max-w-2xl text-base leading-7 whitespace-pre-line text-espresso">
                    {question.body}
                  </p>
                  {question.mine ? (
                    <OwnQuestion
                      key={question.body}
                      slug={slug}
                      questionId={question.id}
                      initialBody={question.body}
                    />
                  ) : null}
                  {question.answers.length > 0 ? (
                    <ul className="mt-4 space-y-4 border-l border-line pl-4">
                      {question.answers.map((answer) => (
                        <li key={answer.id}>
                          <p className="text-sm text-muted">
                            {formatPersonName(answer.user.name)}
                            {answer.fromAdmin ? " · Satıcı" : ""} ·{" "}
                            {day(answer.createdAt)}
                          </p>
                          <p className="mt-1 max-w-2xl text-base leading-7 whitespace-pre-line text-espresso/80">
                            {answer.body}
                          </p>
                          {answer.replies.length > 0 ? (
                            <ul className="mt-3 space-y-3 border-l border-line pl-4">
                              {answer.replies.map((reply) => (
                                <li key={reply.id}>
                                  <p className="text-sm text-muted">
                                    {formatPersonName(reply.user.name)} ·{" "}
                                    {day(reply.createdAt)}
                                  </p>
                                  <p className="mt-1 max-w-2xl text-base leading-7 whitespace-pre-line text-espresso/80">
                                    {reply.body}
                                  </p>
                                </li>
                              ))}
                            </ul>
                          ) : null}
                          {question.mine && answer.fromAdmin ? (
                            <AnswerForm
                              slug={slug}
                              questionId={question.id}
                              parentId={answer.id}
                              label="Yanıtla"
                              fieldLabel="Yanıtın"
                            />
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {isAdmin ? (
                    <AnswerForm slug={slug} questionId={question.id} />
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-base text-espresso/70">Henüz soru yok.</p>
          )}
        </div>
      ) : null}
    </section>
  );
}
