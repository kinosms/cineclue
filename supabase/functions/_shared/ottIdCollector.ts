type Movie = {
  id: number;
  tmdb_id: number;
  tmdb_media_type?: string | null;
};

type OttRow = {
  provider: string;
  provider_content_id: string;
  source_url: string;
};

function extractId(provider: string, link: string): string | null {
  if (provider === "netflix") {
    return link.match(
      /^https:\/\/www\.netflix\.com\/title\/([0-9]{1,20})\/?$/
    )?.[1] ?? null;
  }

  if (provider === "disneyplus") {
    return link.match(
      /^https:\/\/www\.disneyplus\.com\/browse\/entity-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i
    )?.[1]?.toLowerCase() ?? null;
  }

  return null;
}

export async function collectMovieOttIds(
  admin: any,
  movie: Movie
): Promise<string> {
  const apiKey = Deno.env.get(
    "STREAMING_AVAILABILITY_API_KEY"
  );

  if (!apiKey) return "disabled";

  if (
    !movie.tmdb_id ||
    !/^[0-9]+$/.test(String(movie.tmdb_id)) ||
    (movie.tmdb_media_type ?? "movie") !== "movie"
  ) {
    return "invalid_movie";
  }

  let token: string | null = null;

  try {
    const { data: claim, error: claimError } = await admin.rpc(
      "cineclue_claim_ott_id_refresh",
      { p_movie_id: movie.id }
    );

    if (claimError) throw claimError;

    if (claim?.status !== "claimed") {
      return claim?.status ?? "not_claimed";
    }

    token = claim.token;

    if (!token) return "not_claimed";

    const endpoint =
      `https://api.movieofthenight.com/v4/shows/movie/${movie.tmdb_id}?country=kr`;

    const response = await fetch(endpoint, {
      headers: {
        "X-API-Key": apiKey,
        "Accept": "application/json",
      },
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });

    const rows: OttRow[] = [];

    if (response.status !== 404) {
      if (!response.ok) {
        if ([401, 403, 429].includes(response.status)) {
          const { error: pauseError } = await admin.rpc(
            "cineclue_pause_ott_id_api",
            { p_http_status: response.status }
          );

          if (pauseError) {
            console.error("OTT API pause failed", pauseError.code);
          }
        }

        throw new Error(`STREAMING_HTTP_${response.status}`);
      }

      const show = await response.json();

      if (
        show.tmdbId !== `movie/${movie.tmdb_id}` ||
        show.showType !== "movie"
      ) {
        throw new Error("STREAMING_MOVIE_MISMATCH");
      }

      if (
        !show.streamingOptions ||
        typeof show.streamingOptions !== "object" ||
        Array.isArray(show.streamingOptions)
      ) {
        throw new Error("INVALID_STREAMING_RESPONSE");
      }

      const options = show.streamingOptions.kr ?? [];

      if (!Array.isArray(options)) {
        throw new Error("INVALID_STREAMING_OPTIONS");
      }

      const seen = new Set<string>();

      for (const option of options) {
        if (option.type !== "subscription") continue;

        const provider =
          option.service?.id === "netflix"
            ? "netflix"
            : option.service?.id === "disney"
              ? "disneyplus"
              : null;

        if (!provider) continue;

        const link = option.link;

        if (typeof link !== "string") continue;

        const id = extractId(provider, link);

        if (!id) continue;

        const key = `${provider}:${id}`;

        if (seen.has(key)) continue;

        seen.add(key);

        rows.push({
          provider,
          provider_content_id: id,
          source_url: link,
        });
      }
    }

    const { data: saved, error: saveError } = await admin.rpc(
      "cineclue_finish_ott_id_refresh",
      {
        p_movie_id: movie.id,
        p_token: token,
        p_success: true,
        p_rows: rows,
        p_error: null,
      }
    );

    if (saveError) throw saveError;

    return saved === true ? "completed" : "stale";

  } catch (error) {
    if (token) {
      try {
        const { error: finishError } = await admin.rpc(
          "cineclue_finish_ott_id_refresh",
          {
            p_movie_id: movie.id,
            p_token: token,
            p_success: false,
            p_rows: [],
            p_error: String(error).slice(0, 300),
          }
        );

        if (finishError) {
          console.error("OTT ID finish failed", movie.id);
        }
      } catch {
        console.error("OTT ID finish failed", movie.id);
      }
    }

    console.error("OTT ID collection failed", movie.id);

    return "failed";
  }
}
