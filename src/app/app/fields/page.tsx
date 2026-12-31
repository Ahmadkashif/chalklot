import type { Metadata } from "next";
import { FieldsDesk } from "@/client/fields-desk";
import { readFields } from "@/product/town";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Fields" };
export default async function Page({ searchParams }: PageProps<"/app/fields">) { return <FieldsDesk fields={readFields(await pageWorkspace())} start={(await searchParams).add === "1"} />; }
