/* G Laudos — leitura de conta de água com IA (proxy Gemini)
   GET  /api/read-bill  -> { configured: true|false }
   POST /api/read-bill  -> { image: "<base64 jpeg>" } -> { data: { name, propertyId, ... } }
   Chave: variável de ambiente GEMINI_API_KEY (ou GOOGLE_API_KEY) na Vercel. */

const BILL_AI_MODELS = [
  "gemini-flash-latest",
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-flash-lite-latest",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash-lite"
];

const BILL_AI_PROMPT = [
  "Analise a foto de uma conta de água (por exemplo, DAAE Araraquara ou Sabesp) e extraia apenas os dados visíveis.",
  "Responda SOMENTE com um JSON válido, sem explicações e sem markdown, com exatamente estas chaves:",
  "{\"name\":\"nome do cliente/titular/consumidor\",\"propertyId\":\"identificação do imóvel: em conta Sabesp, o N. do Fornecimento; nos demais casos, matrícula, número da ligação, RGI ou código do imóvel\",\"address\":\"logradouro (rua/avenida), sem número, bairro ou cidade\",\"number\":\"número do imóvel\",\"complement\":\"complemento (apto, bloco, casa, fundos), se houver\",\"neighborhood\":\"bairro\",\"city\":\"cidade-UF, ex.: Araraquara-SP\"}",
  "Regras: use string vazia quando o dado não aparecer e nunca invente. Corrija apenas erros visíveis de leitura. Não extraia CPF, CNPJ, CEP nem telefone (não existem na conta de água).",
  "Em propertyId, se houver vários códigos, prefira nesta ordem: N. do Fornecimento (Sabesp, campo 'N. DO FORNECIMENTO', exemplo 86040710157890), matrícula do imóvel, número da ligação, RGI, código do imóvel ou código para débito automático. Nunca use Código do Cliente, Nº do Hidrômetro nem Nº do Débito Automático. Mantenha apenas números.",
  "No endereço, separe o logradouro do número e do complemento quando possível. Em city, use o formato Cidade-UF."
].join("\n");

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

function parseModelJson(text) {
  const source = String(text || "").trim();
  if (!source) return null;
  const unfenced = source.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  const attempts = [unfenced];
  const first = unfenced.indexOf("{");
  const last = unfenced.lastIndexOf("}");
  if (first >= 0 && last > first) attempts.push(unfenced.slice(first, last + 1));
  for (const attempt of attempts) {
    try {
      const parsed = JSON.parse(attempt);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
    } catch { /* try next */ }
  }
  return null;
}

module.exports = async function handler(req, res) {
  try {
    const apiKey = String(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();

    if (req.method === "GET") {
      sendJson(res, 200, { configured: Boolean(apiKey) });
      return;
    }
    if (req.method === "OPTIONS") {
      res.statusCode = 204;
      res.end();
      return;
    }
    if (req.method !== "POST") {
      sendJson(res, 405, { error: "method-not-allowed" });
      return;
    }
    if (!apiKey) {
      sendJson(res, 503, { error: "ai-not-configured" });
      return;
    }

    let body = req.body;
    if (typeof body === "string") {
      try { body = JSON.parse(body); } catch { body = {}; }
    }
    if (Buffer.isBuffer(body)) {
      try { body = JSON.parse(body.toString("utf8")); } catch { body = {}; }
    }
    if (!body || typeof body !== "object") body = {};

    const image = String(body.image || "");
    const base64 = image.includes(",") ? image.split(",")[1] : image;
    const mimeRaw = String(body.mimeType || "image/jpeg").trim().toLowerCase();
    const mimeType = mimeRaw === "image/png" ? "image/png" : "image/jpeg";
    if (!base64 || base64.length < 100 || base64.length > 9 * 1024 * 1024) {
      sendJson(res, 400, { error: "image-required" });
      return;
    }

    let lastStatus = 0;
    let lastDetail = "";
    for (const model of BILL_AI_MODELS) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      let upstream;
      try {
        upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{
              role: "user",
              parts: [
                { text: BILL_AI_PROMPT },
                { inlineData: { mimeType, data: base64 } }
              ]
            }],
            generationConfig: { temperature: 0, responseMimeType: "application/json" }
          })
        });
      } catch {
        clearTimeout(timer);
        lastStatus = 504;
        lastDetail = "timeout-or-network";
        continue;
      }
      clearTimeout(timer);

      if (upstream.status === 404) {
        continue;
      }
      if (!upstream.ok) {
        let detail = "";
        try {
          const errPayload = await upstream.json();
          detail = errPayload && errPayload.error && errPayload.error.message
            ? String(errPayload.error.message)
            : "";
        } catch { /* ignore */ }
        lastStatus = upstream.status;
        lastDetail = detail.slice(0, 300);
        if (upstream.status === 429) continue;
        if (upstream.status === 400 || upstream.status === 401 || upstream.status === 403) {
          sendJson(res, 502, { error: "ai-upstream", upstreamStatus: upstream.status, detail: lastDetail });
          return;
        }
        continue;
      }

      let payload = null;
      try { payload = await upstream.json(); } catch { payload = null; }
      const parts = payload && payload.candidates && payload.candidates[0]
        && payload.candidates[0].content && payload.candidates[0].content.parts;
      const text = Array.isArray(parts)
        ? parts.map((part) => (part && part.text ? part.text : "")).join("").trim()
        : "";
      const parsed = parseModelJson(text);
      if (parsed) {
        sendJson(res, 200, { data: parsed, model });
        return;
      }
      lastStatus = 502;
      lastDetail = "format";
      continue;
    }

    if (lastStatus === 429) {
      sendJson(res, 429, { error: "ai-rate-limit", detail: lastDetail });
      return;
    }
    sendJson(res, 502, {
      error: "ai-upstream",
      upstreamStatus: lastStatus || 502,
      detail: lastDetail || "ai-failed"
    });
  } catch {
    sendJson(res, 500, { error: "server-error" });
  }
};
