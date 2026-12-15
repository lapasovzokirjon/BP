import { q } from '@/lib/db';
import { handle, requireUser } from '@/lib/http';
export const dynamic = 'force-dynamic';

// O'quvchilar: kursga yozilgan barcha leadlar, qarzi bilan
export const GET = handle(async () => {
  await requireUser();
  const rows = await q(`select l.id,l.first_name,l.last_name,l.phone,l.city,l.stage,l.course_id,c.name as course,
      l.course_price::float8 as price, l.study_start::text as study_start, l.study_end::text as study_end,
      l.exam_date::text as exam_date, l.docs_given_at::text as docs_given_at, u.name as assignee,
      coalesce((select sum(amount) from payments p where p.lead_id=l.id),0)::float8 as paid
    from leads l left join courses c on c.id=l.course_id left join users u on u.id=l.assignee_id
    where l.course_id is not null order by l.study_start desc nulls last, l.id desc limit 3000`);
  return Response.json({ students: rows });
});
