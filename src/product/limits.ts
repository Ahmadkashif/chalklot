import { db } from "../server/db.ts";
import { scoped } from "../server/scoped.ts";

/** How to count each limit of your own in product.config.ts. "members" and "storageMb" are counted by the kit. */
export const counters: Record<string, (workspaceId: string) => number> = {
  fields: (id) => scoped(id).count("field"),
  // Seasons that are over don't count.
  seasons: (id) => (db().prepare("select count(*) n from season where workspace_id = ? and json_extract(doc, '$.to') >= date('now', '-1 day')").get(id) as { n: number }).n,
};
