import { handleOttRefresh } from "../_shared/ottRefresh.ts";

Deno.serve(req => handleOttRefresh(req, false, true));
