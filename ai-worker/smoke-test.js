export default {
  async fetch(request, env) {
    if (request.method !== "POST") {
      return Response.json({
        service: "Gamma AI Workers AI smoke test",
        usage: "POST JSON { \"prompt\": \"Say hello\" }"
      });
    }

    let payload;
    try {
      payload = await request.json();
    } catch (_) {
      return Response.json({ ok: false, error: "invalid_json" }, { status: 400 });
    }

    if (!payload || typeof payload.prompt !== "string" ||
        !payload.prompt.trim() || payload.prompt.length > 1000) {
      return Response.json({ ok: false, error: "invalid_prompt" }, { status: 400 });
    }

    const model = env.CLOUDFLARE_MODEL || "@cf/google/gemma-4-26b-a4b-it";

    try {
      const result = await env.AI.run(model, {
        messages: [{ role: "user", content: payload.prompt }],
        max_tokens: 160,
        temperature: 0.2
      });

      const reply = result && (result.response ||
        (result.choices && result.choices[0] &&
         result.choices[0].message && result.choices[0].message.content));

      if (typeof reply !== "string" || !reply.trim()) {
        return Response.json({
          ok: false,
          model,
          error: "empty_response",
          rawResult: result
        }, { status: 502 });
      }

      return Response.json({ ok: true, model, reply });
    } catch (error) {
      return Response.json({
        ok: false,
        model,
        error: String(error && error.message || "workers_ai_request_failed")
      }, { status: 502 });
    }
  }
};
