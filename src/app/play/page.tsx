import { PlayApp } from '@/components/PlayApp';
import { FarmApp } from '@/components/farm/FarmApp';

export default async function PlayPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode } = await searchParams;
  return mode === 'free' ? <FarmApp /> : <PlayApp />;
}
