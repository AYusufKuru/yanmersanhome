import "server-only";

import { prisma } from "@/lib/db";
import { formatPersonName } from "@/lib/format";
import { getSellerProfile } from "@/lib/legal-identity";
import { mailConfigured, sendMail } from "@/lib/mail";
import { absoluteUrl } from "@/lib/site";

/*
 * Account and product-question mails. Each one loads what it needs by id,
 * runs after the response (call it inside `after`) and never throws: a mail
 * problem must not undo what the visitor just did. Errors are logged without
 * addresses or names.
 */

async function safely(label: string, work: () => Promise<void>) {
  if (!mailConfigured()) {
    return;
  }
  try {
    await work();
  } catch {
    console.error(`${label} gönderilemedi.`);
  }
}

/** Welcome mail right after a customer opens an account. */
export function sendWelcomeMail(userId: string) {
  return safely("Hoş geldin e-postası", async () => {
    const [user, profile] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, name: true },
      }),
      getSellerProfile(),
    ]);
    if (!user) {
      return;
    }
    await sendMail({
      to: user.email,
      subject: `${profile.brand} hesabınız açıldı`,
      text: [
        `Merhaba ${formatPersonName(user.name)},`,
        "",
        `${profile.brand} hesabınız açıldı. Siparişlerinizi, adreslerinizi ve istek listenizi hesabınızdan izleyebilirsiniz.`,
        "",
        `Hesabım: ${absoluteUrl("/hesap")}`,
        "",
        `Bu hesabı siz açmadıysanız ${profile.email} adresinden bize bildirin.`,
        "",
        profile.brand,
      ].join("\n"),
    });
  });
}

/** Security notice after a password reset or change. */
export function sendPasswordChangedMail(userId: string) {
  return safely("Şifre değişikliği e-postası", async () => {
    const [user, profile] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, name: true },
      }),
      getSellerProfile(),
    ]);
    if (!user) {
      return;
    }
    await sendMail({
      to: user.email,
      subject: `${profile.brand} şifreniz değiştirildi`,
      text: [
        `Merhaba ${formatPersonName(user.name)},`,
        "",
        "Hesabınızın şifresi az önce değiştirildi. Diğer cihazlardaki oturumlar kapatıldı.",
        "",
        "Bu değişikliği siz yapmadıysanız hemen şifrenizi yenileyin:",
        absoluteUrl("/hesap/sifre"),
        `ve ${profile.email} adresinden bize haber verin.`,
        "",
        profile.brand,
      ].join("\n"),
    });
  });
}

async function loadQuestion(questionId: string) {
  return prisma.productQuestion.findUnique({
    where: { id: questionId },
    select: {
      body: true,
      user: { select: { email: true, name: true } },
      product: { select: { name: true, slug: true } },
    },
  });
}

function productLink(slug: string) {
  return absoluteUrl(`/urun/${slug}`);
}

/** Tells the store a customer asked a question about a product. */
export function notifyNewQuestion(questionId: string) {
  return safely("Yeni soru bildirimi", async () => {
    const [question, profile] = await Promise.all([
      loadQuestion(questionId),
      getSellerProfile(),
    ]);
    if (!question) {
      return;
    }
    await sendMail({
      to: profile.email,
      subject: `Yeni ürün sorusu: ${question.product.name}`,
      text: [
        `${question.product.name} için yeni bir soru geldi:`,
        "",
        question.body,
        "",
        `Cevaplamak için: ${absoluteUrl("/admin/yorumlar?sekme=sorular")}`,
        `Ürün sayfası: ${productLink(question.product.slug)}`,
      ].join("\n"),
    });
  });
}

/** Tells the asker the store answered their question. */
export function notifyQuestionAnswered(questionId: string, answer: string) {
  return safely("Soru cevabı e-postası", async () => {
    const [question, profile] = await Promise.all([
      loadQuestion(questionId),
      getSellerProfile(),
    ]);
    if (!question) {
      return;
    }
    await sendMail({
      to: question.user.email,
      subject: `Sorunuz cevaplandı: ${question.product.name}`,
      text: [
        `Merhaba ${formatPersonName(question.user.name)},`,
        "",
        `${question.product.name} hakkındaki sorunuz cevaplandı.`,
        "",
        `Sorunuz: ${question.body}`,
        `Cevap: ${answer}`,
        "",
        `Ürün sayfası: ${productLink(question.product.slug)}`,
        "",
        profile.brand,
      ].join("\n"),
    });
  });
}

/** Tells the store the asker replied to the store's answer. */
export function notifyQuestionReply(questionId: string, reply: string) {
  return safely("Soru yanıtı bildirimi", async () => {
    const [question, profile] = await Promise.all([
      loadQuestion(questionId),
      getSellerProfile(),
    ]);
    if (!question) {
      return;
    }
    await sendMail({
      to: profile.email,
      subject: `Ürün sorusuna yanıt: ${question.product.name}`,
      text: [
        `${question.product.name} sorusunda müşteri cevabınıza yanıt yazdı.`,
        "",
        `Soru: ${question.body}`,
        `Yanıt: ${reply}`,
        "",
        `Ürün sayfası: ${productLink(question.product.slug)}`,
      ].join("\n"),
    });
  });
}
