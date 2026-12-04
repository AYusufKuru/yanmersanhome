"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AnswerForm,
  OwnQuestion,
  QuestionForm,
  ReviewForm,
} from "@/components/storefront/feedback-forms";
import {
  formatRating,
  StarRow,
} from "@/components/storefront/rating-summary";
import type { RatingCounts } from "@/lib/feedback";
import { formatPersonName } from "@/lib/format";

type Author = { name: string };

export type ProductReview = {
  id: string;
  rating: number;
  body: string;
  createdAt: Date;
  user: Author;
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
    <article className="rounded-2xl bg-[#f6f1ea] p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-sm font-medium text-espresso">
          {initial || "?"}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-espresso">{name}</p>
          <p className="text-xs text-muted">{day(review.createdAt)}</p>
        </div>
      </div>
      <div className="mt-2">
        <StarRow value={review.rating} />
      </div>
      <p className="mt-2 text-sm leading-6 whitespace-pre-line text-espresso/85">
        {review.body}
      </p>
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

  return (
    <section
      id="degerlendirmeler"
      className="mt-12 scroll-mt-28 border-t border-line pt-8"
    >
      <h2 className="text-2xl font-semibold text-espresso">Müşteri Yorumları</h2>
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-2">
        <div>
          <p className="text-4xl font-semibold tracking-tight text-espresso">
            {score}
          </p>
          <div className="mt-2">
            <StarRow
              value={reviewCount > 0 ? (ratingAverage ?? 0) : 0}
              size="md"
            />
          </div>
          <p className="mt-1 text-sm text-muted">
            ({reviewCount} Değerlendirme)
          </p>
          <ul className="mt-5 space-y-2">
            {([5, 4, 3, 2, 1] as const).map((star) => {
              const share =
                reviewCount > 0
                  ? Math.round((counts[star] / reviewCount) * 100)
                  : 0;
              return (
                <li key={star} className="grid grid-cols-[4.5rem_1fr_2.5rem] items-center gap-3 text-sm text-espresso">
                  <span>
                    {star} Yıldız
                  </span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-[#ece4da]">
                    <span
                      className="block h-full rounded-full bg-[#3d2b22]"
                      style={{ width: `${share}%` }}
                    />
                  </span>
                  <span className="text-right text-muted">%{share}</span>
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <div className="flex items-center justify-between gap-3 text-sm">
            <p className="inline-flex items-center gap-1.5 font-medium text-espresso">
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                <path
                  d="M4 8.5h16v9H4z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
                <circle cx="12" cy="13" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <path d="M9 8.5 10.2 6h3.6L15 8.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              </svg>
              Yorumlar ({reviewCount})
            </p>
            <button
              type="button"
              onClick={showAll}
              className="text-espresso/80 hover:text-espresso"
            >
              Tüm Yorumları Gör →
            </button>
          </div>
          <div className="mt-3">
            {current ? (
              <ReviewCard review={current} />
            ) : (
              <p className="rounded-2xl bg-[#f6f1ea] p-4 text-sm text-muted">
                Henüz değerlendirme yok.
              </p>
            )}
          </div>
          {reviews.length > 1 ? (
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

      {open ? (
        <div className="mt-8 border-t border-line pt-6">
          {reviews.length > 0 ? (
            <ul className="space-y-4">
              {reviews.map((review) => (
                <li key={review.id}>
                  <ReviewCard review={review} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Henüz değerlendirme yok.</p>
          )}
          {signedIn ? (
            <ReviewForm
              key={`${ownReview?.rating ?? 0}-${ownReview?.body ?? ""}`}
              slug={slug}
              initialRating={ownReview?.rating ?? 0}
              initialBody={ownReview?.body ?? ""}
              editing={ownReview !== null}
            />
          ) : (
            <MemberPrompt text="Yorum ve puan için üye girişi gerekli." />
          )}
          <div id="soru-cevap" className="mt-10 scroll-mt-28">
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
                          {answer.fromAdmin ? " · Yönetici" : ""} ·{" "}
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
        </div>
      ) : null}
    </section>
  );
}
