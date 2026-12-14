// Normalize Sri Lankan mobile numbers (e.g., 0771234567 -> 94771234567)
export function formatSLPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    return "94" + digits.slice(1);
  }
  if (digits.startsWith("94") && digits.length === 11) {
    return digits;
  }
  return digits;
}

export async function sendSMS(phone: string, message: string): Promise<boolean> {
  const apiKey = process.env.SMS_API_KEY;
  const senderId = process.env.SMS_SENDER_ID || "ThunderShin";
  const recipient = formatSLPhone(phone);

  // Safe Sandbox Fallback when API key is not yet configured
  if (!apiKey || apiKey === "your_sl_sms_gateway_key") {
    console.log(`[SMS SANDBOX] To: ${recipient} | Sender: ${senderId} | Msg: ${message}`);
    return true;
  }

  try {
    // Compatible with Text.lk / Notify.lk HTTP API
    const res = await fetch("https://app.text.lk/api/v3/sms/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        recipient,
        sender_id: senderId,
        type: "plain",
        message,
      }),
    });

    return res.ok;
  } catch (error) {
    console.error("SMS Gateway Dispatch Error:", error);
    return false;
  }
}

export async function sendWhatsApp(phone: string, message: string): Promise<boolean> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const recipient = formatSLPhone(phone);

  // Safe Sandbox Fallback when Meta WhatsApp credentials are not yet configured
  if (!token || !phoneId || token === "your_meta_whatsapp_token") {
    console.log(`[WHATSAPP SANDBOX] To: ${recipient} | Msg: ${message}`);
    return true;
  }

  try {
    const res = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: recipient,
        type: "text",
        text: { body: message },
      }),
    });

    return res.ok;
  } catch (error) {
    console.error("WhatsApp Cloud API Dispatch Error:", error);
    return false;
  }
}