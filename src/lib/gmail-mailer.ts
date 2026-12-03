import nodemailer from "nodemailer";

export function isGmailConfigured(): boolean {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

export async function sendGmailBollettino(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<void> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) {
    throw new Error("Variabili GMAIL_USER o GMAIL_APP_PASSWORD non configurate.");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `"Agri-Hub Taviano" <${user}>`,
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html,
  });
}
