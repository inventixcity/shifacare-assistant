import { requireUser, authErrorResponse } from "@/lib/auth";
import { confirmProposal } from "@/lib/assistant/planner";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(["PATIENT"]);
    const { id } = await ctx.params;
    const r = await confirmProposal(user, id);
    return Response.json(r);
  } catch (e) {
    console.error("[proposal confirm]", e);
    const res = (() => {
      try {
        return authErrorResponse(e);
      } catch {
        return null;
      }
    })();
    return res ?? Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
