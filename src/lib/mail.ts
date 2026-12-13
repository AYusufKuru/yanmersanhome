import "server-only";

import nodemailer from "nodemailer";

type MailInput = {
  to: string;
  subject: string;
  text: string;
};

function smtpSettings() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASSWORD ?? "";
  const from = (process.env.MAIL_FROM || user)?.trim();
  const port = Number(process.env.SMTP_PORT || "587");
  if (!host || !user || !pass || !from || !Number.isInteger(port)) {
    return null;
  }
  return {
    host,
    user,
    pass,
    from,
    port,
    secure: port === 465,
  };
}

export function mailConfigured() {
  return smtpSettings() !== null;
}

export async function sendMail(input: MailInput) {
  const settings = smtpSettings();
  if (!settings) {
    return { sent: false as const };
  }

  const transport = nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    auth: { user: settings.user, pass: settings.pass },
    // Fail fast instead of holding the serverless function for minutes.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });

  try {
    await transport.sendMail({
      from: settings.from,
      to: input.to,
      subject: input.subject,
      text: input.text,
    });
  } catch (error) {
    console.error("SMTP gönderimi başarısız.", smtpFailure(error));
    throw error;
  }
  return { sent: true as const };
}

/**
 * Why the SMTP server refused, without addresses or server text: nodemailer's
 * `code` (EAUTH, ECONNECTION, ETIMEDOUT, EENVELOPE…), the SMTP reply code
 * (535 bad login, 550/553 sender refused…) and the step that failed.
 */
function smtpFailure(error: unknown) {
  if (!error || typeof error !== "object") {
    return { code: typeof error };
  }
  const field = (name: string) =>
    name in error ? String((error as Record<string, unknown>)[name]) : "";
  return {
    code: field("code"),
    responseCode: field("responseCode"),
    command: field("command"),
  };
}
