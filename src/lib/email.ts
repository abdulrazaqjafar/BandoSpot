import "server-only";

export async function sendLoginOtpEmail(params: {
  to: string;
  name: string;
  code: string;
  locale: "en" | "sw";
}): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || "BandoSpot <onboarding@resend.dev>";

  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[BandoSpot 2FA DEV] RESEND_API_KEY missing. OTP for", params.to, "is:", params.code);
      return { ok: true };
    }
    return {
      ok: false,
      error:
        params.locale === "sw"
          ? "Huduma ya kutuma msimbo wa usalama haijasanidiwa."
          : "Security code email service is not configured.",
    };
  }

  const isSw = params.locale === "sw";
  const subject = isSw
    ? `${params.code} ni msimbo wako wa kuingia BandoSpot`
    : `${params.code} is your BandoSpot sign-in code`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #0f172a;">
      <div style="background: #0c2d26; color: #ffffff; padding: 18px 22px; border-radius: 16px 16px 0 0;">
        <strong style="font-size: 18px; letter-spacing: -0.01em;">BandoSpot</strong>
        <span style="display: block; font-size: 12px; color: #a7f3d0; margin-top: 2px;">
          ${isSw ? "Uthibitisho wa Hatua Mbili (2FA)" : "Two-Factor Authentication (2FA)"}
        </span>
      </div>
      <div style="border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 16px 16px; padding: 24px; background: #ffffff;">
        <p style="margin: 0 0 12px; font-size: 14px;">
          ${isSw ? `Habari ${params.name || ""},` : `Hello ${params.name || ""},`}
        </p>
        <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.5; color: #334155;">
          ${
            isSw
              ? "Tumia msimbo huu wa tarakimu 6 kukamilisha kuingia kwenye akaunti yako ya BandoSpot. Msimbo huu utaisha baada ya dakika 5:"
              : "Use this 6-digit verification code to complete signing in to your BandoSpot account. It expires in 5 minutes:"
          }
        </p>
        <div style="background: #f4f7f5; border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 18px;">
          <span style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 28px; font-weight: 800; letter-spacing: 0.28em; color: #0c2d26;">
            ${params.code}
          </span>
        </div>
        <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #64748b;">
          ${
            isSw
              ? "Kama hukuomba kuingia, puuza ujumbe huu na hakikisha nenosiri lako liko salama."
              : "If you did not try to sign in, you can safely ignore this email."
          }
        </p>
      </div>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("[BandoSpot 2FA Resend Error]", res.status, errText);
      return {
        ok: false,
        error: isSw
          ? "Imeshindwa kutuma msimbo wa uthibitisho kwa barua pepe. Jaribu tena."
          : "Failed to send verification code email. Please try again.",
      };
    }

    return { ok: true };
  } catch (err) {
    console.error("[BandoSpot 2FA Fetch Error]", err);
    return {
      ok: false,
      error: isSw
        ? "Hitilafu ya mtandao wakati wa kutuma msimbo wa OTP."
        : "Network error while sending OTP code.",
    };
  }
}
