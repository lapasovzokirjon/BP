import { handle, requireUser } from '@/lib/http';
import { q } from '@/lib/db';
export const dynamic = 'force-dynamic';
export const GET = handle(async () => {
  const me = await requireUser();
  const users = await q('select id,name,role,active from users order by active desc, name');
  return Response.json({ me, users });
});
