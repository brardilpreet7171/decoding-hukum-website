// Vercel serverless function: sends website enquiries to the private Telegram inbox.
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return res.status(503).json({ error: "The contact service is not configured yet. Please try again later." });

  const body = req.body || {};
  const name = String(body.name || "").trim().slice(0, 120);
  const email = String(body.email || "").trim().slice(0, 254);
  const subject = String(body.subject || "General enquiry").trim().slice(0, 160);
  const message = String(body.message || "").trim().slice(0, 4000);
  if (!name || !email || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Please enter a valid name, email address and message." });
  }

  const text = ["NEW WEBSITE ENQUIRY — DECODING HUKUM", "", "Name: " + name, "Email: " + email, "Subject: " + subject, "", "Message:", message].join("\n");
  try {
    const response = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text })
    });
    const result = await response.json();
    if (!response.ok || !result.ok) {
      console.error("Telegram delivery failed:", result.description || response.status);
      return res.status(502).json({ error: "Telegram could not receive the message. Please try again later." });
    }
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Contact API error:", error.message);
    return res.status(500).json({ error: "Unable to send your message right now." });
  }
};
