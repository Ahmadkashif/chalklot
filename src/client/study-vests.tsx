import { study } from "@/engine/study";
/** One vest for each group in the test season, filled by how much of its share it got. */
function Vests({ none, low, name }: { none: number; low: number; name: string }) {
  const n = study.leagues, cols = 13;
  return <svg viewBox={`0 0 ${cols * 22} ${Math.ceil(n / cols) * 27}`} role="img" aria-label={name}><defs><path id="v" d="M3 1h4q3 4 6 0h4v6l2 3v13H1V10l2-3z" /></defs>{Array.from({ length: n }, (_, i) => { const from = n - none, half = n - low, x = (i % cols) * 22 + 1, y = Math.floor(i / cols) * 27 + 1; return <use key={i} href="#v" x={x} y={y} className={i >= from ? "vest-none" : i >= half ? "vest-low" : "vest-ok"} />; })}</svg>;
}
export function StudyVests() {
  const s = study["x1.5"], low = Math.round(s.first.below), none = Math.round(s.first.none);
  return (
    <div className="vests">
      <figure><Vests none={none} low={low} name={`First come, first served: ${none} of ${study.leagues} groups got nothing, ${low - none} more got less than three quarters of their share`} /><figcaption><h3>First come, first served</h3><p>{none} groups get nothing, and {low - none} more get less than three quarters of their share. Average of 20 orders of arrival.</p></figcaption></figure>
      <figure><Vests none={s.ours.none} low={s.ours.below} name={`Chalklot: every one of ${study.leagues} groups got at least three quarters of its share`} /><figcaption><h3>Chalklot</h3><p>Every group gets at least {Math.floor(s.ours.worst * 100)}% of its share, and the fields are used {Math.round((s.ours.hours / s.first.hours - 1) * 100)}% more hours.</p></figcaption></figure>
    </div>
  );
}
