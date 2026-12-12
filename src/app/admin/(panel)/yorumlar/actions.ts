"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { importedReviewSchema } from "@/lib/feedback-schema";
import { notifyQuestionAnswered } from "@/lib/notify-mail";

const id = z.string().trim().min(1).max(64);
const answer = z.object({
  questionId: id,
  body: z.string().trim().min(2).max(800),
});

const back = "/admin/yorumlar";

/** Every product page may show the changed review or question. */
function refresh(slug: string | undefined) {
  revalidatePath(back);
  if (slug) {
    revalidatePath(`/urun/${slug}`);
  }
}

export type AddReviewState = { error?: string; ok?: boolean };

/** Adds a review the admin copied in by hand from another platform. */
export async function addImportedReview(
  _state: AddReviewState,
  formData: FormData,
): Promise<AddReviewState> {
  await requireAdmin();
  const parsed = importedReviewSchema.safeParse({
    productId: formData.get("productId") ?? "",
    authorName: formData.get("authorName") ?? "",
    source: formData.get("source") ?? "",
    rating: formData.get("rating"),
    body: formData.get("body") ?? "",
    date: formData.get("date") ?? "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Bilgiler geçersiz." };
  }
  const product = await prisma.product.findUnique({
    where: { id: parsed.data.productId },
    select: { slug: true },
  });
  if (!product) {
    return { error: "Ürün bulunamadı." };
  }
  await prisma.review.create({
    data: {
      productId: parsed.data.productId,
      authorName: parsed.data.authorName,
      source: parsed.data.source,
      rating: parsed.data.rating,
      body: parsed.data.body,
      ...(parsed.data.date ? { createdAt: parsed.data.date } : {}),
    },
  });
  refresh(product.slug);
  return { ok: true };
}

export async function deleteReview(formData: FormData) {
  await requireAdmin();
  const parsed = id.safeParse(formData.get("id"));
  if (!parsed.success) {
    redirect(`${back}?hata=gecersiz`);
  }
  const review = await prisma.review.findUnique({
    where: { id: parsed.data },
    select: { product: { select: { slug: true } } },
  });
  await prisma.review.deleteMany({ where: { id: parsed.data } });
  refresh(review?.product.slug);
  redirect(`${back}?bildirim=silindi`);
}

export async function deleteQuestion(formData: FormData) {
  await requireAdmin();
  const parsed = id.safeParse(formData.get("id"));
  if (!parsed.success) {
    redirect(`${back}?sekme=sorular&hata=gecersiz`);
  }
  const question = await prisma.productQuestion.findUnique({
    where: { id: parsed.data },
    select: { product: { select: { slug: true } } },
  });
  await prisma.productQuestion.deleteMany({ where: { id: parsed.data } });
  refresh(question?.product.slug);
  redirect(`${back}?sekme=sorular&bildirim=silindi`);
}

export async function deleteAnswer(formData: FormData) {
  await requireAdmin();
  const parsed = id.safeParse(formData.get("id"));
  if (!parsed.success) {
    redirect(`${back}?sekme=sorular&hata=gecersiz`);
  }
  const row = await prisma.productAnswer.findUnique({
    where: { id: parsed.data },
    select: { question: { select: { product: { select: { slug: true } } } } },
  });
  await prisma.productAnswer.deleteMany({ where: { id: parsed.data } });
  refresh(row?.question.product.slug);
  redirect(`${back}?sekme=sorular&bildirim=silindi`);
}

export async function answerQuestionAsStore(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = answer.safeParse({
    questionId: formData.get("questionId"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    redirect(`${back}?sekme=sorular&hata=cevap`);
  }
  const question = await prisma.productQuestion.findUnique({
    where: { id: parsed.data.questionId },
    select: { product: { select: { slug: true } } },
  });
  if (!question) {
    redirect(`${back}?sekme=sorular&hata=gecersiz`);
  }
  await prisma.productAnswer.create({
    data: {
      questionId: parsed.data.questionId,
      userId: admin.id,
      body: parsed.data.body,
    },
  });
  const { questionId, body } = parsed.data;
  after(() => notifyQuestionAnswered(questionId, body));
  refresh(question.product.slug);
  redirect(`${back}?sekme=sorular&bildirim=cevaplandi`);
}
