"use server";

import { unstable_rethrow } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import {
  addressSchema,
  customerLoginSchema,
  guestLookupSchema,
  passwordChangeSchema,
  passwordResetRequestSchema,
  passwordResetSchema,
  profileSchema,
  registerSchema,
} from "@/lib/account-schema";
import { rememberAddress } from "@/lib/account";
import { adoptCart, forgetCart } from "@/lib/cart";
import { adoptWishlist, forgetWishlist } from "@/lib/wishlist";
import { type FieldErrors, fieldIssues } from "@/lib/field-errors";
import {
  clearFailedAttempts,
  countRecentFailures,
  createAccountSession,
  destroyAccountSession,
  endOtherSessions,
  isLoginLocked,
  loginErrorMessage,
  loginLockMessage,
  recordLoginAttempt,
} from "@/lib/auth";
import { isUniqueConflict } from "@/lib/admin/labels";
import { accountCookieName } from "@/lib/account-cookie";
import { rateLimitMessage, visitorOverLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/db";
import { mailConfigured, sendMail } from "@/lib/mail";
import { sendPasswordChangedMail, sendWelcomeMail } from "@/lib/notify-mail";
import {
  createPasswordReset,
  findPasswordReset,
  hashResetToken,
} from "@/lib/password-reset";
import { absoluteUrl } from "@/lib/site";
import {
  hashPassword,
  dummyPasswordHash,
  verifyPassword,
} from "@/lib/password";
import { requireCustomer } from "@/lib/account";

export type AccountState = {
  error?: string;
  /** Per-field messages ("Boş bırakılamaz." / "Hatalı değer girdiniz."). */
  fieldErrors?: FieldErrors;
  saved?: boolean;
  sent?: boolean;
  email?: string;
  redirectTo?: string;
};

export async function registerCustomer(
  _state: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return fieldIssues(parsed.error, formData);
  }

  const { name, email, phone, password } = parsed.data;
  // Same answer whether or not the address is registered, so the form does
  // not tell strangers who has an account.
  const taken =
    "Bu bilgilerle hesap açılamadı. Hesabınız varsa giriş yapın ya da şifrenizi yenileyin.";

  try {
    if (await visitorOverLimit("kayit", 5, 60 * 60 * 1000)) {
      return { error: rateLimitMessage, email };
    }
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      return { error: taken, email };
    }

    const user = await prisma.user.create({
      data: {
        email,
        name,
        phone: phone || null,
        passwordHash: await hashPassword(password),
        role: "CUSTOMER",
      },
      select: { id: true },
    });
    await destroyAccountSession();
    await createAccountSession(user.id);
    await adoptCart(user.id);
    await adoptWishlist(user.id);
    after(() => sendWelcomeMail(user.id));
  } catch (error) {
    unstable_rethrow(error);
    if (isUniqueConflict(error)) {
      return { error: taken, email };
    }
    console.error("Müşteri kaydı tamamlanamadı.");
    return { error: "Hesap şu an açılamadı.", email };
  }

  revalidatePath("/", "layout");
  redirect("/hesap");
}

export async function loginCustomer(
  _state: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const parsed = customerLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return fieldIssues(parsed.error, formData);
  }

  const { email, password } = parsed.data;

  try {
    const failures = await countRecentFailures(email);
    if (isLoginLocked(failures)) {
      return { error: loginLockMessage, email };
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, role: true },
    });
    const passwordOk = await verifyPassword(
      password,
      user?.passwordHash ?? (await dummyPasswordHash()),
    );

    if (user?.role === "ADMIN" && passwordOk) {
      return { error: loginErrorMessage, email };
    }

    const allowed = Boolean(user && user.role === "CUSTOMER" && passwordOk);
    await recordLoginAttempt(email, allowed);
    if (!allowed || !user) {
      return { error: loginErrorMessage, email };
    }

    await clearFailedAttempts(email);
    // A previous member's session in this browser ends here, and the cart
    // and wishlist switch to this member's own.
    await destroyAccountSession();
    await createAccountSession(user.id);
    await adoptCart(user.id);
    await adoptWishlist(user.id);
  } catch (error) {
    unstable_rethrow(error);
    console.error("Müşteri girişi tamamlanamadı.");
    return { error: "Giriş şu an tamamlanamadı.", email };
  }

  revalidatePath("/", "layout");
  // Only a fixed internal target, never a URL taken from the form.
  redirect(formData.get("sonra") === "odeme" ? "/odeme" : "/hesap");
}

export async function logoutCustomer() {
  await destroyAccountSession();
  // The member's cart and wishlist stay with the account, not the browser.
  await forgetCart();
  await forgetWishlist();
  revalidatePath("/", "layout");
  redirect("/hesap");
}

export async function updateProfile(
  _state: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const customer = await requireCustomer();
  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
  });
  if (!parsed.success) {
    return fieldIssues(parsed.error, formData);
  }

  await prisma.user.update({
    where: { id: customer.id },
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone || null,
    },
  });
  revalidatePath("/hesap", "layout");
  return { saved: true };
}

export async function requestPasswordReset(
  _state: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const parsed = passwordResetRequestSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return fieldIssues(parsed.error, formData);
  }

  const { email } = parsed.data;
  if (!mailConfigured()) {
    return { error: "Şifre sıfırlama şu an kullanılamıyor.", email };
  }

  try {
    if (await visitorOverLimit("sifre", 5, 60 * 60 * 1000)) {
      return { error: rateLimitMessage, email };
    }
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (!user) {
      return { sent: true, email };
    }

    const token = await createPasswordReset(user.id);
    if (!token) {
      return { sent: true, email };
    }

    const link = absoluteUrl(`/hesap/sifre/${token}`);
    const sent = await sendMail({
      to: email,
      subject: "Yanmersanhome şifre yenileme",
      text: [
        "Merhaba,",
        "",
        "Şifrenizi yenilemek için bu bağlantıyı açın. Bağlantı 1 saat geçerlidir.",
        "",
        link,
        "",
        "Bu isteği siz yapmadıysanız bu e-postayı yok sayabilirsiniz; şifreniz değişmez.",
        "",
        "Yanmersanhome",
      ].join("\n"),
    });
    if (!sent.sent) {
      await prisma.passwordReset.deleteMany({
        where: { tokenHash: hashResetToken(token) },
      });
      return { error: "E-posta şu an gönderilemedi.", email };
    }
  } catch (error) {
    unstable_rethrow(error);
    console.error("Şifre sıfırlama mektubu gönderilemedi.");
    return { error: "E-posta şu an gönderilemedi.", email };
  }

  return { sent: true, email };
}

export async function resetPassword(
  _state: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const parsed = passwordResetSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return fieldIssues(parsed.error, formData, ["token"]);
  }

  try {
    const reset = await findPasswordReset(parsed.data.token);
    if (!reset) {
      return { error: "Bağlantının süresi dolmuş. Yeni bağlantı isteyin." };
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: reset.userId },
        data: { passwordHash: await hashPassword(parsed.data.password) },
      }),
      prisma.passwordReset.deleteMany({ where: { userId: reset.userId } }),
      prisma.session.deleteMany({ where: { userId: reset.userId } }),
    ]);
    after(() => sendPasswordChangedMail(reset.userId));
  } catch (error) {
    unstable_rethrow(error);
    console.error("Şifre sıfırlanamadı.");
    return { error: "Şifre şu an yenilenemedi." };
  }

  redirect("/hesap?bolum=giris");
}

export async function changePassword(
  _state: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const customer = await requireCustomer();
  const parsed = passwordChangeSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    nextPassword: formData.get("nextPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return fieldIssues(parsed.error, formData);
  }

  const user = await prisma.user.findUnique({
    where: { id: customer.id },
    select: { passwordHash: true },
  });
  const passwordOk = await verifyPassword(
    parsed.data.currentPassword,
    user?.passwordHash ?? (await dummyPasswordHash()),
  );
  if (!passwordOk) {
    return { error: "Mevcut şifre hatalı." };
  }

  await prisma.user.update({
    where: { id: customer.id },
    data: { passwordHash: await hashPassword(parsed.data.nextPassword) },
  });
  // A session someone else may hold must not outlive the old password.
  await endOtherSessions(customer.id, accountCookieName);
  after(() => sendPasswordChangedMail(customer.id));
  return { saved: true };
}

export async function createAddress(
  _state: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const customer = await requireCustomer();
  const parsed = addressSchema.safeParse({
    label: formData.get("label") ?? "",
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    city: formData.get("city"),
    district: formData.get("district"),
    line: formData.get("line"),
    postalCode: formData.get("postalCode"),
  });
  if (!parsed.success) {
    return fieldIssues(parsed.error, formData);
  }

  const id = formData.get("id");
  if (typeof id === "string" && id) {
    // Editing: only the signed-in customer's own address can change.
    const changed = await prisma.address.updateMany({
      where: { id, userId: customer.id },
      data: {
        ...parsed.data,
        label: parsed.data.label || null,
        postalCode: parsed.data.postalCode || null,
      },
    });
    if (changed.count !== 1) {
      return { error: "Adres bulunamadı." };
    }
    revalidatePath("/hesap");
    revalidatePath("/odeme");
    return { saved: true };
  }

  const count = await prisma.address.count({ where: { userId: customer.id } });
  if (count >= 10) {
    return { error: "En fazla 10 adres kaydedebilirsiniz." };
  }

  await rememberAddress(customer.id, parsed.data);
  revalidatePath("/hesap");
  revalidatePath("/odeme");
  return { saved: true };
}

export async function deleteAddress(formData: FormData) {
  const customer = await requireCustomer();
  const id = formData.get("id");
  if (typeof id === "string" && id) {
    await prisma.address.deleteMany({
      where: { id, userId: customer.id },
    });
  }
  revalidatePath("/hesap");
  revalidatePath("/odeme");
}

export async function lookupGuestOrder(
  _state: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const parsed = guestLookupSchema.safeParse({
    number: formData.get("number"),
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return fieldIssues(parsed.error, formData);
  }

  if (await visitorOverLimit("siparis-ara", 10, 15 * 60 * 1000)) {
    return { error: rateLimitMessage };
  }

  const order = await prisma.order.findFirst({
    where: { number: parsed.data.number, email: parsed.data.email },
    select: { lookupToken: true },
  });
  if (!order) {
    return { error: "Bu numara ve e-posta ile sipariş yok." };
  }

  // Opened with a full page load by the form (secret token in the URL).
  return { redirectTo: `/siparis/${order.lookupToken}` };
}
