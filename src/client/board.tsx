import { clock, type Field, SHORT, span } from "@/product/view";

/** Twelve vests. The number is the background, the second one the text on it. */
export const VESTS: [string, string][] = [["#C8102E", "#fff"], ["#FFD23F", "#14281C"], ["#1D4ED8", "#fff"], ["#FF8A3D", "#14281C"], ["#6B2FB3", "#fff"], ["#8ED8FF", "#14281C"], ["#FFB3D1", "#14281C"], ["#14213D", "#fff"], ["#8A1538", "#fff"], ["#B8F2DC", "#14281C"], ["#D5DAE1", "#14281C"], ["#6F4320", "#fff"]];
export const vestOf = (leagues: { id: string }[], id: string): [string, string] => VESTS[Math.max(0, leagues.findIndex((l) => l.id === id)) % VESTS.length];
export type Block = { id: string; row: string; from: number; to: number; part: number; parts: number; who: string; what: string; vest: [string, string]; dim?: boolean; bad?: boolean; locked?: boolean; ghost?: string; press?: () => void };
export type Row = { id: string; label: string; sub?: string; field: Field; day: number; off?: string | null };
/** Fields as strips of grass with the hours running over them. A mown stripe is one hour. A field without lights goes dark at dusk. */
export function Board({ rows, blocks, dark, label }: { rows: Row[]; blocks: Block[]; dark: number; label: string }) {
  const open = rows.flatMap((r) => { const h = r.field.hours[r.day]; return h ? [h.from, h.to] : []; }).concat(blocks.flatMap((b) => [b.from, b.to]));
  if (!open.length) return <p className="note">No field is open on this day.</p>;
  const a = Math.floor(Math.min(...open) / 60) * 60, z = Math.ceil(Math.max(...open) / 60) * 60, n = (z - a) / 60, x = (t: number) => `${((t - a) / (z - a)) * 100}%`, w = (f: number, t: number) => `${((t - f) / (z - a)) * 100}%`;
  return (
    <div className="board" role="group" aria-label={label} tabIndex={0} style={{ "--hours": n } as React.CSSProperties}>
      <div className="board-in">
        <div className="board-hours" aria-hidden="true">{Array.from({ length: n }, (_, i) => <span key={i}>{clock(a + i * 60)}</span>)}</div>
        <ul>{rows.map((r) => {
          const h = r.field.hours[r.day], here = blocks.filter((b) => b.row === r.id).sort((p, q) => p.from - q.from || p.part - q.part), parts = Math.max(r.field.parts, 1), end = h ? (r.field.lights ? h.to : Math.min(h.to, Math.max(h.from, dark))) : 0;
          return (
            <li key={r.id} className="strip-row"><div className="strip-name"><strong>{r.label}</strong>{r.sub && <small>{r.sub}</small>}</div>
              <div className="strip" data-parts={parts}>
                {h && !r.off ? <><i className="shut" style={{ left: 0, width: w(a, h.from) }} /><i className="shut" style={{ left: x(h.to), right: 0 }} />{end < h.to && <i className="dusk" style={{ left: x(end), width: w(end, h.to) }}><span>Dark, no lights</span></i>}</> : <i className="shut" style={{ left: 0, right: 0 }}><span>{r.off ?? "Not open"}</span></i>}
                {here.map((b) => { const style = { left: x(b.from), width: w(b.from, b.to), top: `${(b.part / parts) * 100}%`, height: `${(b.parts / parts) * 100}%`, ...(b.dim ? {} : { "--vest": b.vest[0], "--on": b.vest[1] }) } as React.CSSProperties, inside = <><b>{b.who}</b>{" "}<span>{b.what}</span></>, name = `${b.who}, ${b.what}, ${r.label}, ${span(b.from, b.to)}${b.locked ? ", locked" : ""}${b.bad ? ", breaks a rule" : ""}${b.ghost ? `, ${b.ghost}` : ""}`;
                  return b.press ? <button key={b.id} type="button" className="block" data-dim={b.dim || undefined} data-bad={b.bad || undefined} data-locked={b.locked || undefined} data-ghost={b.ghost ? true : undefined} style={style} aria-label={name} title={name} onClick={b.press}>{inside}</button> : <div key={b.id} className="block" data-dim={b.dim || undefined} data-ghost={b.ghost ? true : undefined} style={style} role="img" aria-label={name} title={name}>{inside}</div>; })}
              </div></li>);
        })}</ul>
      </div>
    </div>
  );
}
export const Days = ({ value, set, count }: { value: number; set: (d: number) => void; count: (d: number) => number }) => <div className="days" role="group" aria-label="Day of the week">{[1, 2, 3, 4, 5, 6, 0].map((d) => <button key={d} type="button" aria-pressed={value === d} onClick={() => set(d)}><b>{SHORT[d]}</b><small>{count(d)}<span className="sr"> {count(d) === 1 ? "time" : "times"}</span></small></button>)}</div>;
