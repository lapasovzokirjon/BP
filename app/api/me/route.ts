import { handle, requireUser } from '@/lib/http';
import { q, one } from '@/lib/db';
export const dynamic = 'force-dynamic';
export const GET = handle(async () => {
  const me = await requireUser();
  const users = await q('select id,name,role,active from users order by active desc, name');
  // Bugungi ishlar: vaqti kelgan yoki o'tgan qayta aloqalar (menejerga o'ziniki, adminga hammasi)
  const c = await one<any>(`select
      count(*) filter (where next_action_at < now())::int as overdue,
      count(*) filter (where next_action_at < (date_trunc('day', now() at time zone 'Asia/Tashkent') + interval '1 day') at time zone 'Asia/Tashkent')::int as due,
      count(*) filter (where stage='new')::int as fresh
    from leads where stage not in ('lost','graduated') ${me.role === 'admin' ? '' : 'and assignee_id=$1'}`, me.role === 'admin' ? [] : [me.id]);
  const sources = await q(`select distinct coalesce(nullif(utm_source,''),source) as s from leads where coalesce(nullif(utm_source,''),source) is not null order by 1`);
  return Response.json({ me, users, counts: c, sources: sources.map((r: any) => r.s) });
});
