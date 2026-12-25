import { db, hasDatabase } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!hasDatabase || !db) {
    return Response.json({
      ok: true,
      storage: "local",
      database: false,
    });
  }
  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true, storage: "postgres", database: true });
  } catch {
    // Keep the existing failure behavior when a DATABASE_URL is configured but unreachable.
    return Response.json(
      { ok: false, storage: "postgres", database: true, error: "数据库连接失败" },
      { status: 500 },
    );
  }
}
