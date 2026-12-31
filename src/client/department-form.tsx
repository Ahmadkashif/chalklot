"use client";
import { useState } from "react";
import type { Department } from "@/product/view";
import { Num, Say, Text, useRun } from "./bits";
import { send } from "./send";
export function DepartmentForm({ first }: { first: Department }) {
  const [d, setD] = useState(first), { busy, error, note, run } = useRun();
  return <form onSubmit={(e) => { e.preventDefault(); void run(async () => { await send("/api/department", d, "PUT"); return "Saved."; }); }}><Text label="Who leagues can call or write to" hint="Printed on each letter, such as a name, a phone number and an email address" value={d.contact} set={(contact) => setD({ ...d, contact })} max={200} /><Num label="Days to answer or appeal" value={d.appealDays} set={(appealDays) => setD({ ...d, appealDays })} min={1} max={60} /><Say error={error} note={note} /><button type="submit" disabled={busy}>Save</button></form>;
}
