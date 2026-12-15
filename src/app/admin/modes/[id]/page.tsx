import Link from 'next/link';
import { getAdminMatchingMode } from '@/actions/matching-modes';
import { MatchingModeForm } from '@/feature/Admin/MatchingModeForm';
import { unstable_noStore as noStore } from 'next/cache';

export default async function EditMatchingModePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  noStore();
  const { id } = await params;
  const mode = await getAdminMatchingMode(id);

  if (!mode || mode.deletedAt || !mode.definition) {
    return (
      <div className="bg-gray-800 p-6 rounded-lg text-gray-300 space-y-2">
        <p>
          {!mode
            ? 'モードが見つかりません。'
            : mode.deletedAt
              ? '削除済みのモードは編集できません。一覧から復元してください。'
              : `モードの定義を読み取れません: ${mode.parseError}`}
        </p>
        <Link href="/admin/modes" className="text-indigo-400 hover:text-indigo-300">
          一覧へ戻る
        </Link>
      </div>
    );
  }

  return <MatchingModeForm modeId={id} initial={mode.definition} />;
}
