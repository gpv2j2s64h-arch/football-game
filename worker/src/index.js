const API_BASE = "https://api.football-data.org/v4";
const ALLOWED_ORIGIN = "https://gpv2j2s64h-arch.github.io";

function corsHeaders(origin) {
  const allowed = origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN;
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function json(data, status, origin, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(origin),
      ...extra
    }
  });
}

function validDate(value) {
  if (typeof value !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== "GET") {
      return json({ error: "Method not allowed" }, 405, origin, { "Allow": "GET, OPTIONS" });
    }
    const url = new URL(request.url);
    let upstreamPath;
    let cacheSeconds = 60;

    if (url.pathname === "/health") {
      return json({ status: "ok", configured: Boolean(env.FOOTBALL_API_KEY) }, 200, origin);
    }
    if (!env.FOOTBALL_API_KEY) {
      return json({ error: "Football data service is not configured" }, 503, origin);
    }

    if (url.pathname === "/api/competitions") {
      upstreamPath = "/competitions";
      cacheSeconds = 3600;
    } else if (url.pathname === "/api/matches") {
      const from = url.searchParams.get("from");
      const to = url.searchParams.get("to");
      const competition = url.searchParams.get("competition");
      if (!validDate(from) || !validDate(to) || to < from) {
        return json({ error: "Use valid from and to dates in YYYY-MM-DD format" }, 400, origin);
      }
      const start = Date.parse(from + "T00:00:00Z");
      const end = Date.parse(to + "T00:00:00Z");
      if ((end - start) / 86400000 > 30) {
        return json({ error: "Date range cannot exceed 31 calendar days" }, 400, origin);
      }
      const params = new URLSearchParams({ dateFrom: from, dateTo: to });
      if (competition) params.set("competitions", competition);
      upstreamPath = "/matches?" + params.toString();
    } else {
      if (url.pathname !== "/api/standings") return json({ error: "Not found" }, 404, origin);
      const competition = url.searchParams.get("competition");
      if (!competition || !/^[A-Za-z0-9_-]{2,20}$/.test(competition)) {
        return json({ error: "A valid competition code is required" }, 400, origin);
      }
      upstreamPath = "/competitions/" + encodeURIComponent(competition) + "/standings";
      cacheSeconds = 900;
    }

    try {
      const upstream = await fetch(API_BASE + upstreamPath, {
        headers: { "X-Auth-Token": env.FOOTBALL_API_KEY },
        cf: { cacheTtl: cacheSeconds, cacheEverything: true }
      });
      const body = await upstream.text();
      let data;
      try { data = JSON.parse(body); }
      catch { data = { error: "The football data provider returned an invalid response" }; }

      if (!upstream.ok) {
        const status = upstream.status === 429 ? 503 :
          (upstream.status >= 500 ? 502 : upstream.status);
        return json({
          error: "Football data provider request failed",
          providerStatus: upstream.status
        }, status, origin);
      }
      return json(data, 200, origin, {
        "Cache-Control": "public, max-age=" + cacheSeconds
      });
    } catch {
      return json({ error: "Unable to reach the football data provider" }, 502, origin);
    }
  }
};
