import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { mailConfigured, sendMail } from "@/lib/mail";
import { absoluteUrl } from "@/lib/site";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Keeps one request per e-mail and product and mails a confirmation link
 * (double opt-in). Nothing is sent about stock until the link is confirmed.
 */
export async function requestStockAlert(slug: string, email: string) {
  if (!mailConfigured()) {
    return { error: "Stok bildirimi şu an kullanılamıyor." };
  }
  // Unconfirmed requests are kept at most a week (see the KVKK notice).
  await prisma.stockAlert.deleteMany({
    where: {
      confirmedAt: null,
      createdAt: { lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    },
  });
  const product = await prisma.product.findFirst({
    where: { slug, status: "ACTIVE" },
    select: { id: true, name: true, stock: true },
  });
  if (!product) {
    return { error: "Ürün bulunamadı." };
  }
  if (product.stock > 0) {
    return { error: "Bu ürün şu an stokta; hemen sipariş verebilirsiniz." };
  }

  const existing = await prisma.stockAlert.findUnique({
    where: { productId_email: { productId: product.id, email } },
    select: { confirmedAt: true },
  });
  if (existing?.confirmedAt) {
    return { saved: true as const };
  }

  const token = randomBytes(24).toString("base64url");
  await prisma.stockAlert.upsert({
    where: { productId_email: { productId: product.id, email } },
    create: { productId: product.id, email, confirmToken: hashToken(token) },
    update: { confirmToken: hashToken(token) },
  });
  const sent = await sendMail({
    to: email,
    subject: `${product.name} için stok bildirimini onaylayın`,
    text: [
      "Merhaba,",
      "",
      `${product.name} yeniden stoğa girdiğinde size haber vermemiz istendi.`,
      "Bu isteği siz yaptıysanız onaylamak için bağlantıyı açın:",
      absoluteUrl(`/stok-bildirimi/${token}`),
      "",
      "Siz yapmadıysanız bu e-postayı yok sayın; adresiniz onaylanmadan kullanılmaz.",
      "",
      "Yanmersanhome",
    ].join("\n"),
  }).catch(() => ({ sent: false as const }));
  if (!sent.sent) {
    return { error: "Onay e-postası gönderilemedi. Yeniden deneyin." };
  }
  return { saved: true as const };
}

/** Looks up an unconfirmed request by its mailed token. */
export async function findPendingStockAlert(token: string) {
  if (!token || token.length > 100) {
    return null;
  }
  return prisma.stockAlert.findUnique({
    where: { confirmToken: hashToken(token) },
    select: { id: true, product: { select: { name: true, slug: true } } },
  });
}

export async function confirmStockAlert(token: string) {
  const alert = await findPendingStockAlert(token);
  if (!alert) {
    return false;
  }
  await prisma.stockAlert.update({
    where: { id: alert.id },
    data: { confirmedAt: new Date(), confirmToken: null },
  });
  return true;
}

export async function cancelStockAlert(token: string) {
  const alert = await findPendingStockAlert(token);
  if (alert) {
    await prisma.stockAlert.delete({ where: { id: alert.id } });
  }
}

/**
 * Mails everyone who confirmed and waits for the product once it is back in
 * stock, then deletes their address. Without SMTP the requests wait.
 * Never throws: a mail problem must not undo the stock change that caused it.
 */
export async function notifyStockAlerts(productId: string) {
  if (!mailConfigured()) {
    return { sent: 0 };
  }
  try {
    const product = await prisma.product.findFirst({
      where: { id: productId, status: "ACTIVE", stock: { gt: 0 } },
      select: {
        name: true,
        slug: true,
        stockAlerts: {
          where: { confirmedAt: { not: null } },
          select: { id: true, email: true },
        },
      },
    });
    if (!product || product.stockAlerts.length === 0) {
      return { sent: 0 };
    }
    const link = absoluteUrl(`/urun/${product.slug}`);
    const sentIds: string[] = [];
    for (const alert of product.stockAlerts) {
      const result = await sendMail({
        to: alert.email,
        subject: `${product.name} yeniden stokta`,
        text: [
          "Merhaba,",
          "",
          `Haber vermemizi istediğiniz ${product.name} yeniden stokta:`,
          link,
          "",
          "Bu e-postayı “Gelince haber ver” isteğinizi onayladığınız için aldınız. Adresiniz bu gönderimden sonra silindi.",
          "",
          "Yanmersanhome",
        ].join("\n"),
      }).catch(() => ({ sent: false as const }));
      if (result.sent) {
        sentIds.push(alert.id);
      }
    }
    if (sentIds.length > 0) {
      await prisma.stockAlert.deleteMany({ where: { id: { in: sentIds } } });
    }
    return { sent: sentIds.length };
  } catch {
    console.error("Stok bildirimi gönderilemedi.");
    return { sent: 0 };
  }
}
