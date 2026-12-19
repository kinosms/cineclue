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
      "Cache-Control": "no-store",
    },
  });
}

function getSessionId(token: string): string {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("INVALID_TOKEN");

  const encoded = parts[1].replace(/-/g, "+").replace(/_/g, "/");
  const padded = encoded.padEnd(Math.ceil(encoded.length / 4) * 4, "=");
  const payload = JSON.parse(atob(padded));
  const id = payload.session_id;

  if (
    typeof id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  ) {
    throw new Error("INVALID_SESSION_ID");
  }

  return id;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return reply(405, { error: "METHOD_NOT_ALLOWED" });
  }

  let releaseLock: (() => Promise<void>) | null = null;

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

    const body = await req.json().catch(() => ({}));
    const sessionHandoff = body?.session_handoff === true;

    const admin = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    if (body?.action === "finalize") {
      const requestId = body.request_id;

      if (
        typeof requestId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId)
      ) {
        return reply(400, { error: "INVALID_REQUEST_ID" });
      }

      const finalized = await admin.rpc(
        "cineclue_finalize_unlink_session",
        {
          p_user_id: user.id,
          p_request_id: requestId,
          p_new_session_id: getSessionId(token),
        },
      );

      if (finalized.error || finalized.data !== true) {
        return reply(409, {
          error: "SESSION_FINALIZE_FAILED",
        });
      }

      return reply(200, {
        success: true,
        user_id: user.id,
      });
    }

    const check = await client.rpc("cineclue_check_session");

    if (check.error || check.data !== true) {
      return reply(403, { error: "INACTIVE_SESSION" });
    }

    const oldSessionId = getSessionId(token);

    if (sessionHandoff) {
      const claim = await admin.rpc(
        "cineclue_claim_unlink_session",
        {
          p_user_id: user.id,
          p_session_id: oldSessionId,
        },
      );

      if (claim.error || claim.data !== true) {
        return reply(403, { error: "INACTIVE_SESSION" });
      }
    }

    if (sessionHandoff) {
      const cleanup = await admin.rpc(
        "cineclue_cleanup_unlink_handoff",
        {
          p_user_id: user.id,
          p_session_id: getSessionId(token),
        },
      );

      if (cleanup.error || cleanup.data !== true) {
        return reply(403, { error: "INACTIVE_SESSION" });
      }
    }

    const expired = await admin
      .from("cineclue_unlink_locks")
      .delete()
      .eq("user_id", user.id)
      .not("handoff_ready_at", "is", null)
      .lt(
        "handoff_ready_at",
        new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      );

    if (expired.error) {
      return reply(500, { error: "LOCK_RECOVERY_FAILED" });
    }

    const requestId = crypto.randomUUID();

    const acquired = await admin
      .from("cineclue_unlink_locks")
      .insert({
        user_id: user.id,
        request_id: requestId,
      });

    if (acquired.error) {
      return reply(
        acquired.error.code === "23505" ? 409 : 500,
        { error: "UNLINK_LOCK_FAILED" },
      );
    }

    releaseLock = async () => {
      const released = await admin
        .from("cineclue_unlink_locks")
        .delete()
        .eq("user_id", user.id)
        .eq("request_id", requestId);

      if (released.error) {
        throw new Error("UNLINK_LOCK_RELEASE_FAILED");
      }
    };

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

    if (sessionHandoff) {
      const sessionClient = createClient(url, anonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      });

      const signed = await sessionClient.auth.signInWithPassword({
        email: internalEmail,
        password,
      });

      const session = signed.data?.session;

      if (
        signed.error ||
        !session ||
        signed.data?.user?.id !== user.id
      ) {
        return reply(500, {
          error: "SESSION_REISSUE_FAILED",
        });
      }

      const newSessionId = getSessionId(session.access_token);

      const staged = await admin
        .from("cineclue_unlink_locks")
        .update({
          old_session_id: oldSessionId,
          new_session_id: newSessionId,
          handoff_ready_at: new Date().toISOString(),
        })
        .eq("user_id", user.id)
        .eq("request_id", requestId)
        .select("request_id")
        .single();

      if (staged.error || staged.data?.request_id !== requestId) {
        return reply(500, {
          error: "SESSION_HANDOFF_FAILED",
        });
      }

      releaseLock = null;

      return reply(200, {
        success: true,
        reused: false,
        user_id: user.id,
        request_id: requestId,
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      });
    }

    return reply(200, {
      success: true,
      reused: false,
    });

  } catch {
    return reply(500, { error: "INTERNAL_ERROR" });
  } finally {
    if (releaseLock) {
      try {
        await releaseLock();
      } catch {
        console.error("UNLINK_LOCK_RELEASE_FAILED");
      }
    }
  }
});
