import { q, one, logEvent } from '@/lib/db';
import { handle, body, requireUser, HttpError } from '@/lib/http';
import { stageName } from '@/lib/util';

// Qayta aloqa natijasi: bitta bosishda izoh + keyingi qo'ng'iroq vaqti + kerak bo'lsa bosqich
export const POST = handle(async (req, { params }) => {
  const me = await requireUser();
  const id = Number(params.id);
  const b: any = await body(req);
  const lead = await one<any>('select id, stage from leads where id=$1', [id]);
  if (!lead) throw new HttpError(404, 'Lead topilmadi');
  const result = String(b.result || '').trim().slice(0, 100);
  const note = String(b.note || '').trim().slice(0, 2000);
  if (!result && !note) throw new HttpError(400, 'Natijani tanlang');
  const next = b.next_action_at ? new Date(b.next_action_at) : null;
  if (next && isNaN(+next)) throw new HttpError(400, "Vaqt noto'g'ri");
  let stage: string | null = null;
  if (b.stage === 'lost') stage = 'lost';
  else if (b.stage === 'thinking' && ['new', 'contact'].includes(lead.stage)) stage = 'thinking';
  else if (lead.stage === 'new') stage = 'contact';
  await q(`update leads set next_action_at=$2, updated_at=now()${stage ? ', stage=$3' : ''}${stage === 'lost' ? ', lost_reason=$4' : ''} where id=$1`,
    stage === 'lost' ? [id, next, stage, result || note] : stage ? [id, next, stage] : [id, next]);
  const when = next ? ` → keyingi aloqa: ${new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(next)}` : '';
  await logEvent(id, me.id, 'touch', `📞 ${result || 'Izoh'}${note ? ': ' + note : ''}${when}`);
  if (stage && stage !== lead.stage) await logEvent(id, me.id, 'stage', `Bosqich: ${stageName(lead.stage)} → ${stageName(stage)}`);
  return Response.json({ ok: true, stage: stage || lead.stage });
});
