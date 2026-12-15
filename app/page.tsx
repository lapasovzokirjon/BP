import { Suspense } from 'react';
import Board from '@/components/Board';
export const dynamic = 'force-dynamic';
export default function Page() {
  return <Suspense fallback={<div className="wrap mut">Yuklanmoqda…</div>}><Board /></Suspense>;
}
