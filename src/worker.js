const REPOS = new Set([
  "Emma1208/gestion-de-classe",
  "Emma1208/ma-compta-syscohada",
  "Emma1208/modele-cv-lm"
]);

const ALLOWED_ORIGINS = ["https://emma1208.github.io", "null"];

function json(obj, status = 200, headers = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", ...headers }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin)
        ? origin
        : "https://emma1208.github.io",
      "Access-Control-Allow-Methods": "GET,PUT,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-App-Key",
      "Access-Control-Max-Age": "86400"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.headers.get("X-App-Key") !== env.APP_KEY) {
      return json({ error: "cle applicative invalide" }, 403, cors);
    }

    const url = new URL(request.url);
    const repo = url.searchParams.get("repo") || "";
    const path = url.searchParams.get("path") || "";

    if (!REPOS.has(repo)) return json({ error: "depot non autorise" }, 403, cors);
    if (!/^[\w.\-]+$/.test(path)) return json({ error: "chemin invalide" }, 400, cors);

    const ghUrl = `https://api.github.com/repos/${repo}/contents/${path}`;
    const ghHeaders = {
      Authorization: `token ${env.GH_TOKEN}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "hermes-pat-proxy"
    };

    if (request.method === "GET") {
      const r = await fetch(ghUrl, { headers: ghHeaders });
      const d = await r.json();
      if (!r.ok) return json({ error: d.message || "erreur GitHub", status: r.status }, r.status, cors);
      return json({ sha: d.sha, content: d.content, encoding: d.encoding }, 200, cors);
    }

    if (request.method === "PUT") {
      const body = await request.json();
      const payload = {
        message: body.message || "Mise a jour via PWA",
        content: body.content
      };
      if (body.sha) payload.sha = body.sha;

      const r = await fetch(ghUrl, {
        method: "PUT",
        headers: { ...ghHeaders, "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const d = await r.json();
      if (!r.ok) return json({ error: d.message || "erreur GitHub", status: r.status }, r.status, cors);
      return json({ sha: d.content.sha }, 200, cors);
    }

    return json({ error: "methode non autorisee" }, 405, cors);
  }
};
