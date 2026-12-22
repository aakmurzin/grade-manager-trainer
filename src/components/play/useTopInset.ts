import { useEffect, useRef, useState } from 'react';

/** The office is fitted below the goal card; room chips live in the empty corner beside it. */
export function useTopInset() {
  const topRef = useRef<HTMLDivElement>(null);
  const [topInset, setTopInset] = useState(0);
  useEffect(() => {
    const el = topRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const card = el.querySelector<HTMLElement>('.goal');
      setTopInset(card ? el.offsetTop + card.offsetHeight : 0);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { topRef, topInset };
}
