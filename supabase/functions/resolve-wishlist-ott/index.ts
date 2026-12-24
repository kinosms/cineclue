Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const testKey = Deno.env.get("OTT_TEST_KEY");

  if (!testKey || req.headers.get("x-ott-test-key") !== testKey) {
    return Response.json(
      { error: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const started = Date.now();

  try {
    const response = await fetch(
      "https://www.themoviedb.org/movie/496243/watch?locale=KR",
      {
        signal: AbortSignal.timeout(10000),
        redirect: "follow",
      }
    );

    const html = await response.text();

    return Response.json({
      http_status: response.status,
      elapsed_ms: Date.now() - started,
      html_length: html.length,
      has_justwatch_links: html.includes("click.justwatch.com"),
      has_netflix_id: html.includes("81221938"),
      has_tving_id: html.includes("M000287633"),
      has_watcha_id: html.includes("mdRL4eL"),
      has_wavve_id: html.includes("MV_EN01_EN000000008"),
    });

  } catch (error) {
    return Response.json({
      error: String(error),
      elapsed_ms: Date.now() - started,
    }, { status: 502 });
  }
});
