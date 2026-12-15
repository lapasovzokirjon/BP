'use client';
import { useEffect } from 'react';
// Telefonda jadval kataklariga ustun nomini yozib qo'yadi
export default function StackLabels() {
  useEffect(() => {
    const run = () => document.querySelectorAll('table.stack').forEach(t => {
      const h = Array.from(t.querySelectorAll('thead th')).map(x => x.textContent || '');
      t.querySelectorAll('tbody tr').forEach(tr => Array.from(tr.children).forEach((td, i) => { if (!(td as HTMLElement).dataset.l) (td as HTMLElement).dataset.l = h[i] || ''; }));
    });
    run();
    const o = new MutationObserver(run); o.observe(document.body, { childList: true, subtree: true });
    return () => o.disconnect();
  }, []);
  return null;
}
