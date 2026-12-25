import { RememberMode } from '@/components/InstallApp';
import { PlayApp } from '@/components/PlayApp';
import { FarmApp } from '@/components/farm/FarmApp';

export default async function PlayPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode } = await searchParams;
  const free = mode === 'free';
  return (
    <>
      <RememberMode mode={free ? 'free' : 'trainer'} />
      {free ? <FarmApp /> : <PlayApp />}
    </>
  );
}
