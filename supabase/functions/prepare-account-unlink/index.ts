import "@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "@supabase/supabase-js";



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

    if (!url || !anonKey || !serviceKey) {
      return reply(500, { error: "SERVER_CONFIG_ERROR" });
    }

    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return reply(401, { error: "UNAUTHORIZED" });
    }

    const token = authorization.slice(7);

    const client = createClient(url, anonKey, {
      global: {
        headers: { Authorization: authorization },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data, error } = await client.auth.getUser(token);

    if (error || !data?.user) {
      return reply(401, { error: "INVALID_SESSION" });
    }

    const user = data.user;

    const check = await client.rpc("cineclue_check_session");

    if (check.error || check.data !== true) {
      return reply(403, { error: "INACTIVE_SESSION" });
    }

    const admin = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const before = await admin.auth.admin.getUserById(user.id);

    if (before.error || !before.data?.user) {
      return reply(500, { error: "USER_LOOKUP_FAILED" });
    }

    const identities = before.data.user.identities ?? [];

    const snsProviders = ["google", "kakao"];
    const linkedSNS = identities.filter(
      i => snsProviders.includes(i.provider)
    );

    if (linkedSNS.length === 0) {
      return reply(409, { error: "SNS_NOT_LINKED" });
    }

    const internalEmail = user.id + "@backup.invalid";

    if (identities.some(i => i.provider === "email")) {
      if (before.data.user.email !== internalEmail) {
        return reply(409, { error: "EXISTING_EMAIL_IDENTITY" });
      }

      return reply(200, {
        success: true,
        reused: true,
      });
    }

    const random = crypto.getRandomValues(new Uint8Array(32));

    const password = Array.from(random)
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");

    const updated = await admin.auth.admin.updateUserById(
      user.id,
      {
        email: internalEmail,
        password,
        email_confirm: true,
      },
    );

    if (updated.error || !updated.data?.user) {
      return reply(500, { error: "PREPARATION_FAILED" });
    }

    const after = updated.data.user;

    if (
      after.id !== user.id ||
      after.email !== internalEmail ||
      !after.identities?.some(i => i.provider === "email") ||
      !linkedSNS.every(previous =>
        after.identities?.some(current =>
          current.provider === previous.provider &&
          current.identity_id === previous.identity_id &&
          current.id === previous.id
        )
      )
    ) {
      return reply(500, { error: "VERIFICATION_FAILED" });
    }

    return reply(200, {
      success: true,
      reused: false,
    });

  } catch {
    return reply(500, { error: "INTERNAL_ERROR" });
  }
});
