
module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Only POST requests are allowed."
    });
  }

  const message = req.body && req.body.message;

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      error: "Please enter a message."
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "GEMINI_API_KEY is not configured."
    });
  }

  const today = new Date().toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  const models = [
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite"
  ];

  try {
    let lastError = "";

    for (const model of models) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{
                text:
                  "You are X DREAMS AI. Answer clearly in the user's language. " +
                  "Today's date in India is " + today + ". " +
                  "Use this date when asked for today's date. " +
                  "Do not invent current news, recruitment notices, exam dates " +
                  "or government updates. If live information is unavailable, " +
                  "say clearly that you cannot verify it."
              }]
            },
            contents: [{
              role: "user",
              parts: [{ text: message.trim() }]
            }]
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        lastError =
          data.error?.message || `HTTP ${response.status}`;
        continue;
      }

      const reply = (
        data.candidates?.[0]?.content?.parts || []
      )
        .map(part => part.text || "")
        .join("")
        .trim();

      if (reply) {
        return res.status(200).json({ reply });
      }

      lastError = "The model returned an empty response.";
    }

    console.error("Gemini API error:", lastError);

    return res.status(502).json({
      error: "Both free model attempts failed. Please try later.",
      details: lastError
    });

  } catch (error) {
    console.error("Chat API error:", error);

    return res.status(500).json({
      error: "Unable to connect to the AI service."
    });
  }
};
