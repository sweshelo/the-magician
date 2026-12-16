import { getImageUrl } from '@/helper/image';
import master from '@/submodule/suit/catalog/catalog';

const JOKER_TABLE = [
  { suffix: '1st', color: 'border-cyan-500' },
  { suffix: '2nd', color: 'border-yellow-500' },
];

interface DeckCardGridProps {
  cards: string[];
  jokers?: string[];
}

export const DeckCardGrid = ({ cards, jokers }: DeckCardGridProps) => {
  // 編集中も40枚分の行数を基準にし、カードの大きさを一定に保つ。
  const rows = `round(up, ${Math.max(40, cards.length)} / var(--columns), 1)`;

  return (
    <>
      <div className="flex h-[43rem] min-h-0 w-full max-w-[76.5rem] overflow-y-auto border-y-3 border-white bg-slate-800/35 p-2 [container-type:size] sm:p-4">
        <div
          className="m-auto flex w-full flex-wrap justify-center [--columns:5] min-[32rem]:[--columns:8] landscape:[--columns:10]"
          style={{ maxWidth: `calc(100cqh / ${rows} * 28 / 39 * var(--columns))` }}
        >
          {cards.map((catalogId, index) => (
            <div
              key={`deck-preview-${catalogId}-${index}`}
              className="dnd-clickable aspect-[28/39] w-[calc(100%/var(--columns))] rounded border-2 border-slate-600"
              style={{
                backgroundImage: `url(${getImageUrl(catalogId)})`,
                backgroundSize: 'cover',
              }}
            />
          ))}
        </div>
      </div>
      {jokers && jokers.length > 0 && (
        <div className="my-1 flex w-full shrink-0 flex-col items-center gap-2 sm:my-2">
          <div className="text-center text-lg">JOKER</div>
          <div className="flex w-full flex-wrap justify-center gap-2 sm:gap-6">
            {jokers.map((catalogId, index) => {
              return (
                <div
                  key={catalogId}
                  className={`w-full max-w-90 border ${JOKER_TABLE[index].color} px-2 py-1 sm:flex-1`}
                >
                  {JOKER_TABLE[index].suffix}: {master.get(catalogId)?.id}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};
