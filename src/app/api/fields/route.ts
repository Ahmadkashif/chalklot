import { z } from "zod";
import { FieldShape } from "@/product/shapes";
import { addFields, readFields } from "@/product/town";
import { api } from "@/server/api";
export const GET = api(({ ws }) => ({ fields: readFields(ws) }));
export const POST = api(async ({ ws, body }) => ({ fields: addFields(ws, (await body(z.object({ fields: z.array(FieldShape).min(1).max(200) }))).fields) }));
