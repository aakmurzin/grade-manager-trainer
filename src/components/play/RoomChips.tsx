import { useEffect, useRef, useState } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';

/** Which room the camera shows; null is the whole company. A new room gets the focus. */
export function useFocusRoom(roomCount: number) {
  const [focusRoom, setFocusRoom] = useState<number | null>(0);
  const prev = useRef(roomCount);
  useEffect(() => {
    if (roomCount > prev.current) setFocusRoom(roomCount - 1);
    prev.current = roomCount;
  }, [roomCount]);
  return [focusRoom, setFocusRoom] as const;
}

export function RoomChips({
  count,
  value,
  onPick,
}: {
  count: number;
  value: number | null;
  onPick: (room: number | null) => void;
}) {
  const { t } = useLocale();
  if (count < 2) return null;
  return [...Array(count).keys(), null].map((i) => (
    <button
      key={i ?? 'all'}
      type="button"
      className={`chip${value === i ? ' is-active' : ''}`}
      aria-pressed={value === i}
      aria-label={i == null ? undefined : t('build.room', { n: i + 1 })}
      onClick={() => onPick(i)}
    >
      {i == null ? t('build.all') : i + 1}
    </button>
  ));
}
