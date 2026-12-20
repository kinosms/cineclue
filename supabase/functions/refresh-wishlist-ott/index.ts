import { createClient } from "npm:@supabase/supabase-js@2";

const CACHE_MS = 24 * 60 * 60 * 1000;
const MAX_MOVIES = 30;
const CONCURRENCY = 5;

const PROVIDERS: Record<number, string> = {
  8: "netflix",
  1796: "netflix",
  337: "disneyplus",
  1883: "tving",
  97: "watcha",
  356: "wavve",
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function reply(status: number, body: object) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return reply(405, { error: "METHOD_NOT_ALLOWED" });
  }

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const tmdbKey = Deno.env.get("TMDB_API_KEY");

    if (!url || !anonKey || !serviceKey || !tmdbKey) {
      return reply(500, { error: "SERVER_CONFIG_ERROR" });
    }

    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return reply(401, { error: "UNAUTHORIZED" });
    }

    const client = createClient(url, anonKey, {
      global: {
        headers: { Authorization: authorization },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: auth, error: authError } =
      await client.auth.getUser(authorization.slice(7));

    if (authError || !auth?.user) {
      return reply(401, { error: "INVALID_SESSION" });
    }

    const { data: active, error: sessionError } =
      await client.rpc("cineclue_check_session");

    if (sessionError || active !== true) {
      return reply(403, { error: "INACTIVE_SESSION" });
    }

    const body = await req.json().catch(() => null);

    if (
      !Array.isArray(body?.movie_ids) ||
      body.movie_ids.length > MAX_MOVIES ||
      body.movie_ids.some(
        (id: unknown) =>
          typeof id !== "number" ||
          !Number.isSafeInteger(id) ||
          id <= 0
      )
    ) {
      return reply(400, { error: "INVALID_MOVIE_IDS" });
    }

    const ids: number[] = [...new Set<number>(body.movie_ids)];

    if (!ids.length) {
      return reply(200, { movies: [], refreshed: 0 });
    }

    const { data: wishes, error: wishError } = await client
      .from("cineclue_wishlist")
      .select("movie_id")
      .eq("user_id", auth.user.id)
      .in("movie_id", ids);

    if (wishError) throw wishError;

    if ((wishes ?? []).length !== ids.length) {
      return reply(403, { error: "MOVIE_NOT_IN_WISHLIST" });
    }

    const admin = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const [movieResult, refreshResult] = await Promise.all([
      admin
        .from("movies")
        .select("id,tmdb_id,tmdb_media_type")
        .in("id", ids),

      admin
        .from("cineclue_ott_refresh")
        .select("*")
        .eq("source", "tmdb")
        .in("movie_id", ids),
    ]);

    if (movieResult.error) throw movieResult.error;
    if (refreshResult.error) throw refreshResult.error;

    const history = new Map(
      (refreshResult.data ?? []).map(row => [row.movie_id, row])
    );

    const states: Record<number, string> = {};
    let refreshed = 0;

    const targets = (movieResult.data ?? []).filter(movie => {
      if (!movie.tmdb_id) {
        states[movie.id] = "unknown";
        return false;
      }

      const old = history.get(movie.id);
      const checked = Date.parse(old?.last_checked_at ?? "");

      if (
        old?.refresh_status === "success" &&
        Number.isFinite(checked) &&
        Date.now() - checked < CACHE_MS
      ) {
        states[movie.id] = "cached";
        return false;
      }

      return true;
    });

    async function refreshMovie(movie: any) {
      let token: string | null = null;

      try {
        const { data: claim, error: claimError } = await admin.rpc(
          "cineclue_claim_ott_refresh",
          {
            p_movie_id: movie.id,
            p_source: "tmdb",
          }
        );

        if (claimError) throw claimError;

        token = claim;

        if (!token) {
          states[movie.id] = "waiting";

          // 다른 요청에서 진행 중인 갱신을 최대 5초 기다림
          for (let attempt = 0; attempt < 10; attempt++) {
            const { data: current, error: readError } = await admin
              .from("cineclue_ott_refresh")
              .select("refresh_status,last_checked_at,refresh_locked_until")
              .eq("movie_id", movie.id)
              .eq("source", "tmdb")
              .maybeSingle();

            if (readError) throw readError;

            const checked = Date.parse(current?.last_checked_at ?? "");

            if (
              Number.isFinite(checked) &&
              Date.now() - checked < CACHE_MS
            ) {
              states[movie.id] = "cached";
              return;
            }

            const lockedUntil = Date.parse(
              current?.refresh_locked_until ?? ""
            );

            if (
              current?.refresh_status === "failed" ||
              !Number.isFinite(lockedUntil) ||
              lockedUntil <= Date.now()
            ) {
              states[movie.id] = "failed";
              return;
            }

            await new Promise(resolve => setTimeout(resolve, 500));
          }

          states[movie.id] = "stale";
          return;
        }

        const type = movie.tmdb_media_type === "tv"
          ? "tv"
          : "movie";

        const endpoint =
          `https://api.themoviedb.org/3/${type}/${movie.tmdb_id}/watch/providers`;

        const response = await fetch(
          `${endpoint}?api_key=${encodeURIComponent(tmdbKey!)}`,
          { signal: AbortSignal.timeout(3500) }
        );

        if (!response.ok) {
          throw new Error(`TMDB_HTTP_${response.status}`);
        }

        const result = await response.json();

        if (
          !result.results ||
          typeof result.results !== "object" ||
          Array.isArray(result.results)
        ) {
          throw new Error("INVALID_TMDB_RESPONSE");
        }

        const flatrate = result.results.KR?.flatrate ?? [];

        if (!Array.isArray(flatrate)) {
          throw new Error("INVALID_PROVIDER_RESPONSE");
        }

        const available = new Map<string, any>();

        for (const item of flatrate) {
          const provider = PROVIDERS[item.provider_id];

          if (!provider) continue;

          if (provider === "netflix") {
            if (!available.has(provider) || item.provider_id === 8) {
              available.set(provider, {
                ...item,
                logo_path: "/rK1KljqmbvO9HQa1PBFLILWah72.png",
              });
            }
          } else {
            available.set(provider, item);
          }
        }

        const rows = Array.from(new Set(Object.values(PROVIDERS)))
          .map(provider => {
            const item = available.get(provider);

            return {
              provider,
              availability_status: item
                ? "available"
                : "unavailable",
              offer_types: item ? ["flatrate"] : [],
              logo_path: item?.logo_path ?? null,
            };
          });

        const { data: saved, error: saveError } = await admin.rpc(
          "cineclue_finish_ott_refresh",
          {
            p_movie_id: movie.id,
            p_source: "tmdb",
            p_token: token,
            p_success: true,
            p_rows: rows,
            p_error: null,
          }
        );

        if (saveError) throw saveError;

        if (saved !== true) {
          states[movie.id] = "stale";
          return;
        }

        states[movie.id] = "refreshed";
        refreshed++;

      } catch (error) {
        states[movie.id] = "failed";

        if (token) {
          const { error: finishError } = await admin.rpc(
            "cineclue_finish_ott_refresh",
            {
              p_movie_id: movie.id,
              p_source: "tmdb",
              p_token: token,
              p_success: false,
              p_rows: [],
              p_error: String(error).slice(0, 300),
            }
          );

          if (finishError) {
            console.error("Refresh finish failed", movie.id);
          }
        }
      }
    }

    for (let i = 0; i < targets.length; i += CONCURRENCY) {
      await Promise.all(
        targets.slice(i, i + CONCURRENCY).map(refreshMovie)
      );
    }

    const { data: ott, error: ottError } = await admin
      .from("cineclue_movie_ott")
      .select(`
        movie_id,
        provider,
        provider_content_id,
        logo_path,
        availability_checked_at
      `)
      .in("movie_id", ids)
      .eq("availability_status", "available")
      .in("provider", Array.from(new Set(Object.values(PROVIDERS))));

    if (ottError) throw ottError;

    return reply(200, {
      refreshed,
      movies: ids.map(id => ({
        movie_id: id,
        status: states[id] ?? "unknown",
        providers: (ott ?? []).filter(row => row.movie_id === id),
      })),
    });

  } catch (error) {
    console.error("Wishlist OTT request failed");
    return reply(500, { error: "OTT_REFRESH_FAILED" });
  }
});
