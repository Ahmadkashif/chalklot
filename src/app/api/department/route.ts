import { DepartmentShape } from "@/product/shapes";
import { readDepartment, saveDepartment } from "@/product/town";
import { api } from "@/server/api";
export const GET = api(({ ws }) => ({ department: readDepartment(ws) }));
export const PUT = api(async ({ ws, body }) => { saveDepartment(ws, await body(DepartmentShape)); return { department: readDepartment(ws) }; });
