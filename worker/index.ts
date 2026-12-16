import type { D1DatabaseLike } from "./d1";
import { handleApiRequest } from "./handler";
import { D1DatasetRepository } from "./repo";

/**
 * Worker entrypoint: thin adapter only. All behaviour lives in the
 * framework-free handler core (`worker/handler.ts`), which unit tests
 * exercise directly. The D1 binding is the sole environment input —
 * no secrets are read here, and none are needed for public reads.
 */
export interface ApiEnv {
  DB: D1DatabaseLike;
}

export default {
  async fetch(request: Request, env: ApiEnv): Promise<Response> {
    return handleApiRequest(request, new D1DatasetRepository(env.DB));
  },
};
