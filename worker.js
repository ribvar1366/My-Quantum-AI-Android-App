
export default {
  async fetch(request, env) {
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json; charset=utf-8"
    };

    const reply = (data, status = 200) =>
      new Response(JSON.stringify(data), { status, headers });

    if (request.method === "OPTIONS") {
      return new Response(null, { headers });
    }

    if (request.method !== "POST") {
      return reply({ status: "Quantum AI is online" });
    }

    try {
      if (!env.OPENAI_API_KEY) {
        return reply({ error: "API key is missing" }, 500);
      }

      const body = await request.json();
      const message = body.message;

      if (typeof message !== "string" || !message.trim()) {
        return reply({ error: "Message is required" }, 400);
      }

      if (message.length > 8000) {
        return reply({ error: "Message too long" }, 413);
      }

      const response = await fetch(
        "https://api.openai.com/v1/responses",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${env.OPENAI_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "gpt-6.2-astra",
            instructions: "You are Quantum AI, a helpful assistant. Respond in the language of the user.",
            input: message,
            max_output_tokens: 1200,
            store: false
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return reply({
          error: data.error?.message || "OpenAI request failed"
        }, response.status);
      }

      const answer = (data.output || [])
        .flatMap(item => item.content || [])
        .filter(item => item.type === "output_text")
        .map(item => item.text)
        .join("\n");

      return reply({ reply: answer });

    } catch (error) {
      return reply({ error: "Server error" }, 500);
    }
  }
};
