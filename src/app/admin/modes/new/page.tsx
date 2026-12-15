import { getAdminMatchingMode, type MatchingModeInput } from '@/actions/matching-modes';
import { MatchingModeForm } from '@/feature/Admin/MatchingModeForm';
import { DEFAULT_ROOM_SETTINGS } from '@/constants/room';
import { DEFAULT_DEBUG_RULE } from '@/submodule/suit/matching';
import { unstable_noStore as noStore } from 'next/cache';

/** 新規作成時の初期値（ルーム作成の既定ルール・デバッグはすべて無効、受付停止） */
const BLANK_MODE: MatchingModeInput = {
  displayName: '',
  description: '',
  tags: [],
  sortOrder: 100,
  enabled: false,
  consumesCredit: true,
  rule: { ...DEFAULT_ROOM_SETTINGS.rule, debug: DEFAULT_DEBUG_RULE },
  cardRestriction: null,
  deckRestrictions: [{ type: 'sameNameLimit', max: 3 }],
  ruleModifiers: [],
};

export default async function NewMatchingModePage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  noStore();
  const { from } = await searchParams;

  // ?from=<id> のときは既存モードの内容をコピーする
  const source = from ? await getAdminMatchingMode(from) : null;
  const initial: MatchingModeInput = source?.definition
    ? {
        ...source.definition,
        displayName: `${source.definition.displayName}（コピー）`,
        enabled: false,
      }
    : BLANK_MODE;

  return <MatchingModeForm initial={initial} />;
}
