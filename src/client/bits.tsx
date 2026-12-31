"use client";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { SeasonView } from "@/product/view";
import { clock } from "@/product/view";
import { send } from "./send";

/** A choice of times in steps of 15 minutes. */
export function Time({ label, value, set, from = 360, to = 1380, hint, step = 15 }: { label: string; value: number; set: (t: number) => void; from?: number; to?: number; hint?: string; step?: number }) {
  const all = new Set([value]); for (let t = from; t <= to; t += step) all.add(t);
  return <label className="field"><span>{label}</span><select value={value} onChange={(e) => set(Number(e.target.value))}>{[...all].sort((a, b) => a - b).map((t) => <option key={t} value={t}>{clock(t)}</option>)}</select>{hint && <small>{hint}</small>}</label>;
}
/** A number that can be empty while someone types. The value changes when it is a number within the limits. */
export function Num({ label, value, set, min = 0, max = 1e6, hint, unit }: { label: string; value: number; set: (n: number) => void; min?: number; max?: number; hint?: string; unit?: string }) {
  const [text, setText] = useState(String(value)), last = useRef(value);
  useEffect(() => { if (last.current !== value) { last.current = value; setText(String(value)); } }, [value]);
  const ok = (t: string) => t.trim() !== "" && Number.isInteger(Number(t)) && Number(t) >= min && Number(t) <= max;
  return <label className="field"><span>{label}{unit && <small> ({unit})</small>}</span><input inputMode="numeric" value={text} aria-invalid={!ok(text)} onChange={(e) => { setText(e.target.value); if (ok(e.target.value)) { last.current = Number(e.target.value); set(Number(e.target.value)); } }} onBlur={() => { if (!ok(text)) setText(String(value)); }} />{!ok(text) ? <small className="error">From {min.toLocaleString("en-US")} to {max.toLocaleString("en-US")}</small> : hint && <small>{hint}</small>}</label>;
}
export const Text = ({ label, value, set, max = 100, hint, ...rest }: { label: string; value: string; set: (t: string) => void; max?: number; hint?: string; type?: string; required?: boolean }) => <label className="field"><span>{label}</span><input type="text" maxLength={max} value={value} onChange={(e) => set(e.target.value)} {...rest} />{hint && <small>{hint}</small>}</label>;
export const Tick = ({ children, value, set }: { children: ReactNode; value: boolean; set: (b: boolean) => void }) => <label className="tick"><input type="checkbox" checked={value} onChange={(e) => set(e.target.checked)} /><span>{children}</span></label>;
export const Pick = <T extends string | number>({ label, value, set, options, hint }: { label: string; value: T; set: (v: T) => void; options: [T, string][]; hint?: string }) => <label className="field"><span>{label}</span><select value={value} onChange={(e) => set(options.find(([v]) => String(v) === e.target.value)![0])}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>{hint && <small>{hint}</small>}</label>;
/** Some of a list, as buttons that stay pressed. */
export const Chips = <T extends string | number>({ label, value, set, options, hint }: { label: string; value: T[]; set: (v: T[]) => void; options: [T, string][]; hint?: string }) => <fieldset className="chips"><legend>{label}</legend><div>{options.map(([v, t]) => <button key={v} type="button" className="chip" aria-pressed={value.includes(v)} onClick={() => set(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])}>{t}</button>)}</div>{hint && <small>{hint}</small>}</fieldset>;

export function Sheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={box} className="sheet" aria-labelledby="sheet-title" onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => { if (e.target === box.current) close(); }}>
      <div className="sheet-in"><div className="sheet-head"><h2 id="sheet-title" tabIndex={-1}>{title}</h2><button type="button" className="quiet" onClick={close}>Close</button></div>{children}</div>
    </dialog>
  );
}
/** Runs one thing at a time and keeps its message. */
export function useRun() {
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [note, setNote] = useState("");
  const run = async (f: () => Promise<string | void>) => { setBusy(true); setError(""); setNote(""); try { setNote((await f()) ?? ""); return true; } catch (e) { setError((e as Error).message); return false; } finally { setBusy(false); } };
  return { busy, error, note, run };
}
export const Say = ({ error, note }: { error?: string; note?: string }) => <><p role="alert" className="error">{error}</p><p role="status" className="good">{note}</p></>;

/** What happened to the emails, in one or two sentences. */
export const mailed = (o: { sent?: number; without?: number }, one: string, many: string) => (o.sent ? `${o.sent} ${o.sent === 1 ? one : many}.${o.without ? ` ${o.without} ${o.without === 1 ? "league has" : "leagues have"} no email address. Give ${o.without === 1 ? "it its" : "them their"} link from Requests.` : ""}` : "No email went out. No league here has an email address, or this is the sample, which sends none. Give them their links from Requests.");
/** One season on the screen, and the one way to change it. */
export function useSeason(first: SeasonView) {
  const [view, setView] = useState(first), [error, setError] = useState(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { setView((v) => (first.version >= v.version || first.id !== v.id ? first : v)); }, [first]);
  const post = async (body: object, say?: (out: { view: SeasonView; sent?: number; without?: number }) => string): Promise<string | null> => {
    setBusy(true); setError(""); setNote("");
    try { const out = await send<{ view: SeasonView; sent?: number; without?: number }>(`/api/seasons/${view.id}`, { base: view.version, ...body }); setView(out.view); setNote(say?.(out) ?? ""); return null; }
    catch (e) {
      const x = e as Error & { code?: string };
      if (x.code === "changed") try { setView((await send<{ view: SeasonView }>(`/api/seasons/${view.id}`, {}, "GET")).view); } catch { /* the message below says enough */ }
      setError(x.message); return x.message;
    } finally { setBusy(false); }
  };
  return { view, setView, error, note, busy, post, change: (c: { do: string; [k: string]: unknown }) => post({ ask: "change", change: c }) };
}
export type Desk = ReturnType<typeof useSeason>;
