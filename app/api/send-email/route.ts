import { Resend } from "resend";
import nodemailer from "nodemailer";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { to, subject, body, provider, senderEmail, emailKey } = await req.json();

    if (!to || !subject || !body) {
      return NextResponse.json({ error: "Vastaanottaja, otsikko tai teksti puuttuu." }, { status: 400 });
    }

    // VAIHTOEHTO A: Lähetys käyttäjän omalla Gmaililla (SMTP + App Password)
    if (provider === "Gmail (App Password)" && senderEmail && emailKey) {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: senderEmail,
          pass: emailKey,
        },
      });

      await transporter.sendMail({
        from: senderEmail,
        to: to,
        subject: subject,
        text: body,
      });

      return NextResponse.json({ success: true, method: "Gmail" });
    }

    // VAIHTOEHTO B: Lähetys Resendin kautta (oma API-avain tai .env RESEND_API_KEY)
    const apiKeyToUse = emailKey || process.env.RESEND_API_KEY;
    if (!apiKeyToUse) {
      return NextResponse.json(
        { error: "Lisää Gmail-tunnukset Integrations-sivulle tai RESEND_API_KEY asetuksiin." },
        { status: 400 }
      );
    }

    const resend = new Resend(apiKeyToUse);
    const fromAddress = senderEmail && senderEmail.includes("@") && !senderEmail.endsWith("@gmail.com")
      ? senderEmail
      : "MarketFlow AI <onboarding@resend.dev>";

    const data = await resend.emails.send({
      from: fromAddress,
      to: [to],
      subject: subject,
      text: body,
    });

    if (data.error) {
      return NextResponse.json({ error: data.error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, method: "Resend" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Sähköpostin lähetys epäonnistui" }, { status: 500 });
  }
}
