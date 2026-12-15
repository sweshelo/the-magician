import { getAdminMatchingModes } from '@/actions/matching-modes';
import { MatchingModeList } from '@/feature/Admin/MatchingModeList';
import { unstable_noStore as noStore } from 'next/cache';

export default async function MatchingModesPage() {
  noStore();
  const modes = await getAdminMatchingModes();

  return <MatchingModeList modes={modes} />;
}
