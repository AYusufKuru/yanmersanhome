"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { removeStoredImages, saveUpload } from "@/lib/admin/images";
import { importedReviewSchema, reviewPhotoUrl } from "@/lib/feedback-schema";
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

const maxPhotos = 6;
const maxPhotoBytes = 4 * 1024 * 1024;

/** Downloads one Trendyol review photo as a File for saveUpload. */
async function fetchPhoto(address: string): Promise<File | null> {
  try {
    const response = await fetch(address, {
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    const type = response.headers.get("content-type") ?? "";
    const length = Number(response.headers.get("content-length") ?? 0);
    if (!response.ok || length > maxPhotoBytes) {
      return null;
    }
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength === 0 || bytes.byteLength > maxPhotoBytes) {
      return null;
    }
    return new File([bytes], "yorum", { type: type.split(";")[0]!.trim() });
  } catch {
    return null;
  }
}

/**
 * Adds customer photos to a review: uploaded files and/or Trendyol photo
 * addresses (one per line). Everything is stored on this site.
 */
export async function addReviewPhotos(formData: FormData) {
  await requireAdmin();
  const parsed = id.safeParse(formData.get("id"));
  if (!parsed.success) {
    redirect(`${back}?hata=gecersiz`);
  }
  const review = await prisma.review.findUnique({
    where: { id: parsed.data },
    select: { images: true, product: { select: { slug: true } } },
  });
  if (!review) {
    redirect(`${back}?hata=gecersiz`);
  }

  const files = formData
    .getAll("photos")
    .filter((item): item is File => item instanceof File && item.size > 0);
  const lines = String(formData.get("urls") ?? "")
    .split(/\s+/)
    .filter(Boolean);
  const addresses = lines.map(reviewPhotoUrl);
  if (addresses.some((address) => address === null)) {
    redirect(`${back}?hata=fotograf-adres`);
  }
  if (files.length + addresses.length === 0) {
    redirect(`${back}?hata=fotograf-yok`);
  }
  if (review.images.length + files.length + addresses.length > maxPhotos) {
    redirect(`${back}?hata=fotograf-sayi`);
  }

  const saved: string[] = [];
  let failed = false;
  for (const address of addresses as string[]) {
    const file = await fetchPhoto(address);
    const result = file ? await saveUpload(file) : null;
    if (!result || "error" in result) {
      failed = true;
      break;
    }
    saved.push(result.url);
  }
  for (const file of failed ? [] : files) {
    const result = await saveUpload(file);
    if ("error" in result) {
      failed = true;
      break;
    }
    saved.push(result.url);
  }
  if (failed) {
    await removeStoredImages(saved);
    redirect(`${back}?hata=fotograf`);
  }

  await prisma.review.update({
    where: { id: parsed.data },
    data: { images: { push: saved } },
  });
  refresh(review.product.slug);
  redirect(`${back}?bildirim=fotograf`);
}

/** Removes every photo of a review. */
export async function clearReviewPhotos(formData: FormData) {
  await requireAdmin();
  const parsed = id.safeParse(formData.get("id"));
  if (!parsed.success) {
    redirect(`${back}?hata=gecersiz`);
  }
  const review = await prisma.review.findUnique({
    where: { id: parsed.data },
    select: { images: true, product: { select: { slug: true } } },
  });
  if (!review) {
    redirect(`${back}?hata=gecersiz`);
  }
  await prisma.review.update({
    where: { id: parsed.data },
    data: { images: [] },
  });
  await removeStoredImages(review.images);
  refresh(review.product.slug);
  redirect(`${back}?bildirim=fotograf-silindi`);
}

export async function deleteReview(formData: FormData) {
  await requireAdmin();
  const parsed = id.safeParse(formData.get("id"));
  if (!parsed.success) {
    redirect(`${back}?hata=gecersiz`);
  }
  const review = await prisma.review.findUnique({
    where: { id: parsed.data },
    select: { images: true, product: { select: { slug: true } } },
  });
  await prisma.review.deleteMany({ where: { id: parsed.data } });
  await removeStoredImages(review?.images ?? []);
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
