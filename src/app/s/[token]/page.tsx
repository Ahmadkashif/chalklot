import { LeaguePage } from "@/client/league-page";
import { quiet } from "@/client/quiet";
import { leagueView } from "@/product/entries";
import { pageShare } from "@/server/page";
import { scoped } from "@/server/scoped";
import "../../app/app.css";
export const metadata = quiet("Your fields");
export default async function Page({ params }: PageProps<"/s/[token]">) {
  const { token } = await params, { row, workspaceName, workspaceId } = await pageShare<{ id: string }>("entry", token), v = leagueView({ data: scoped(workspaceId) }, row.id);
  return <main className="league-page mine"><header><p>{workspaceName}, {v.season.name}</p><h1>{v.league.name}</h1></header><LeaguePage first={v} path={`/api/shared/${token}`} staff={false} /><footer><p>{v.contact ? `Questions? ${v.contact}` : `Questions? Call ${workspaceName}.`}</p><p>This page belongs to your league only. Share the link with people who may answer for it.</p></footer></main>;
}
