import { FieldShape } from "@/product/shapes";
import { changeField, removeField } from "@/product/town";
import { api } from "@/server/api";
export const PUT = api(async ({ ws, params, body }) => { ws.data.get("field", params.id, "That field"); return { field: changeField(ws, params.id, await body(FieldShape)) }; });
export const DELETE = api(({ ws, params }) => removeField(ws, params.id));
