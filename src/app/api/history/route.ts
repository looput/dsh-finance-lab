import { db, hasDatabase } from "@/db";
import { reports } from "@/db/schema";
import { and, eq, desc } from "drizzle-orm";
import { syncLocalHistory } from "@/lib/local-store";

export async function POST(req: Request) {
  const { owner, body, id } = await req.json();
  if (!/^[a-f0-9-]{36}$/.test(owner))
    return new Response(null, { status: 400 });

  if (!hasDatabase || !db) {
    const rows = await syncLocalHistory({ owner, body, id });
    return Response.json(rows, {
      headers: { "X-FinPilot-Storage": "local" },
    });
  }

  if (id)
    await db
      .delete(reports)
      .where(and(eq(reports.owner, owner), eq(reports.id, id)));
  if (body && JSON.stringify(body).length < 1000000)
    await db.insert(reports).values({ owner, body });
  return Response.json(
    await db
      .select()
      .from(reports)
      .where(eq(reports.owner, owner))
      .orderBy(desc(reports.created))
      .limit(40),
    { headers: { "X-FinPilot-Storage": "postgres" } },
  );
}
