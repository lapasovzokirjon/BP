import { q, one } from '@/lib/db';
import { handle, requireUser } from '@/lib/http';
import { todayTZ } from '@/lib/util';
export const dynamic = 'force-dynamic';

export const GET = handle(async (req) => {
  await requireUser();
  const sp = new URL(req.url).searchParams;
  const t = todayTZ();
  const from = /^\d{4}-\d{2}-\d{2}$/.test(sp.get('from') || '') ? sp.get('from') : t.slice(0, 8) + '01';
  const to = /^\d{4}-\d{2}-\d{2}$/.test(sp.get('to') || '') ? sp.get('to') : t;
  const L = `(l.created_at at time zone 'Asia/Tashkent')::date between $1 and $2`;
  const P = `p.paid_at between $1 and $2`;
  const a = [from, to];
  const debt = await one<any>(`select coalesce(sum(greatest(d,0)),0)::float8 as total, count(*) filter (where d>0)::int as debtors from (
      select l.course_price - coalesce((select sum(amount) from payments p where p.lead_id=l.id),0) as d from leads l where l.course_price is not null) x`);
  const byCourse = await q(`select c.name, count(l.id)::int as students,
      coalesce(sum(l.course_price),0)::float8 as contract,
      coalesce(sum((select coalesce(sum(amount),0) from payments p where p.lead_id=l.id)),0)::float8 as paid
      from courses c join leads l on l.course_id=c.id
      where (coalesce(l.study_start, (l.created_at at time zone 'Asia/Tashkent')::date)) between $1 and $2
      group by c.name order by contract desc`, a);
  // Reklama manbalari: kanal / reklama / kreativ kesimida (leadlar shu davrda kelgan)
  const by = (expr: string) => q(`select coalesce(nullif(${expr},''),'(noma''lum)') as name, count(distinct l.id)::int as leads,
      count(distinct l.id) filter (where exists(select 1 from payments p where p.lead_id=l.id))::int as buyers,
      coalesce(sum((select coalesce(sum(amount),0) from payments p where p.lead_id=l.id)),0)::float8 as revenue,
      coalesce(sum(greatest(coalesce(l.course_price,0) - (select coalesce(sum(amount),0) from payments p where p.lead_id=l.id),0)),0)::float8 as debt
      from leads l where ${L} group by 1 order by revenue desc, leads desc limit 40`, a);
  const [byChannel, byAd, byCreative] = await Promise.all([
    by(`coalesce(nullif(l.utm_source,''),l.source)`), by('l.utm_content'), by('l.utm_term')]);
  const [tot, rev, byCamp, byMgr, byDay, stages, meta] = await Promise.all([
    one<any>(`select count(*)::int as leads,
        count(*) filter (where exists(select 1 from payments p where p.lead_id=l.id))::int as buyers
        from leads l where ${L}`, a),
    one<any>(`select coalesce(sum(p.amount),0)::float8 as revenue, count(*)::int as payments, count(distinct p.lead_id)::int as buyers from payments p where ${P}`, a),
    q(`select coalesce(nullif(l.utm_campaign,''),'(manba yo''q)') as name, count(distinct l.id)::int as leads,
        count(distinct p.lead_id)::int as buyers, coalesce(sum(p.amount),0)::float8 as revenue
        from leads l left join payments p on p.lead_id=l.id
        where ${L} group by 1 order by revenue desc, leads desc limit 30`, a),
    q(`select coalesce(u.name,'Biriktirilmagan') as name, count(distinct l.id)::int as leads,
        count(distinct p.lead_id)::int as buyers, coalesce(sum(p.amount),0)::float8 as revenue
        from leads l left join users u on u.id=l.assignee_id left join payments p on p.lead_id=l.id
        where ${L} group by 1 order by revenue desc, leads desc`, a),
    q(`select d::date::text as day,
        (select count(*)::int from leads l where (l.created_at at time zone 'Asia/Tashkent')::date=d::date) as leads,
        (select coalesce(sum(amount),0)::float8 from payments p where p.paid_at=d::date) as revenue
        from generate_series($1::date,$2::date,'1 day') d order by d`, a),
    q(`select stage, count(*)::int as n from leads l where ${L} group by stage`, a),
    q(`select meta_status as status, count(*)::int as n from payments p where ${P} group by 1`, a),
  ]);
  return Response.json({ from, to, debt, byCourse, byChannel, byAd, byCreative, leads: tot.leads, buyersFromLeads: tot.buyers, ...rev, byCamp, byMgr, byDay, stages, meta });
});
