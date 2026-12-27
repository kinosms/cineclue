import { createClient } from "npm:@supabase/supabase-js@2";
import {
  createPublicKey,
  verify
} from "node:crypto";

const GOOGLE_KEYS_URL =
  "https://www.gstatic.com/admob/reward/verifier-keys.json";

const AD_UNITS: Record<string, string> = {
  "3004928396": "android",
  "3196500084": "ios"
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let keyCache: Map<string, string> = new Map();
let keyCacheTime = 0;

function reply(status: number, message: string) {
  return new Response(message, {
    status,
    headers: {
      "Content-Type": "text/plain",
      "Cache-Control": "no-store"
    }
  });
}

async function getPublicKey(keyId: string) {
  if (
    Date.now() - keyCacheTime > 3600000 ||
    !keyCache.has(keyId)
  ) {
    const response = await fetch(GOOGLE_KEYS_URL, {
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      throw new Error("GOOGLE_KEYS_UNAVAILABLE");
    }

    const data = await response.json();

    const next = new Map<string, string>();

    for (const key of data.keys || []) {
      if (key.keyId != null && key.pem) {
        next.set(String(key.keyId), key.pem);
      }
    }

    keyCache = next;
    keyCacheTime = Date.now();
  }

  return keyCache.get(keyId);
}

function decodeSignature(value: string) {
  const base = value
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const padded = base.padEnd(
    Math.ceil(base.length / 4) * 4,
    "="
  );

  return Uint8Array.from(
    atob(padded),
    c => c.charCodeAt(0)
  );
}

Deno.serve(async req => {
  if (req.method !== "GET") {
    return reply(405, "METHOD_NOT_ALLOWED");
  }

  try {
    const queryStart = req.url.indexOf("?");

    if (queryStart < 0) {
      return reply(400, "MISSING_QUERY");
    }

    const rawQuery = req.url.slice(queryStart + 1);

    const signatureMatch = rawQuery.match(
      /&signature=([^&]+)&key_id=([0-9]+)$/
    );

    if (!signatureMatch || signatureMatch.index == null) {
      return reply(400, "INVALID_SIGNATURE_FORMAT");
    }

    const signedContent = rawQuery.slice(
      0,
      signatureMatch.index
    );

    const signature = decodeSignature(
      decodeURIComponent(signatureMatch[1])
    );

    const keyId = signatureMatch[2];
    const pem = await getPublicKey(keyId);

    if (!pem) {
      return reply(403, "UNKNOWN_KEY");
    }

    const valid = verify(
      "sha256",
      new TextEncoder().encode(signedContent),
      createPublicKey(pem),
      signature
    );

    if (!valid) {
      return reply(403, "INVALID_SIGNATURE");
    }

    const params = new URLSearchParams(signedContent);

    const required = [
      "ad_unit",
      "reward_amount",
      "reward_item",
      "transaction_id",
      "custom_data",
      "user_id"
    ];

    for (const name of required) {
      if (params.getAll(name).length > 1) {
        return reply(400, "DUPLICATE_PARAMETER");
      }
    }

    // AdMob SSV configuration test: never grant rewards.
    if (
      params.get("user_id") === "ssv_test_user" &&
      params.get("custom_data") === "ssv_test_only"
    ) {
      console.log("[Fake trophy] Signed SSV test passed");
      return reply(200, "OK");
    }

    const adUnit = params.get("ad_unit") || "";
    const platform = AD_UNITS[adUnit];

    if (!platform) {
      return reply(400, "INVALID_AD_UNIT");
    }

    if (
      params.get("reward_amount") !== "3" ||
      params.get("reward_item") !== "mock_trophy"
    ) {
      return reply(400, "INVALID_REWARD");
    }

    const requestId = params.get("custom_data") || "";
    const userId = params.get("user_id") || "";
    const transactionId =
      params.get("transaction_id") || "";

    if (
      !UUID_PATTERN.test(requestId) ||
      !UUID_PATTERN.test(userId) ||
      !transactionId
    ) {
      return reply(400, "INVALID_REQUEST");
    }

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey =
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!url || !serviceKey) {
      return reply(500, "SERVER_CONFIG_ERROR");
    }

    const supabase = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });

    const { data, error } = await supabase.rpc(
      "cineclue_verify_fake_trophy_ad",
      {
        p_request_id: requestId,
        p_user_id: userId,
        p_transaction_id: transactionId,
        p_platform: platform,
        p_reward_amount: 3
      }
    );

    if (error || data?.success !== true) {
      console.error(
        "[Fake trophy] Verification RPC failed",
        error?.code
      );

      return reply(500, "REWARD_PROCESSING_FAILED");
    }

    console.log(
      "[Fake trophy]",
      data.duplicate ? "Duplicate callback" : "Reward granted"
    );

    return reply(200, "OK");

  } catch (error) {
    console.error(
      "[Fake trophy]",
      error instanceof Error ? error.name : "Unknown error"
    );

    return reply(500, "VERIFICATION_FAILED");
  }
});
