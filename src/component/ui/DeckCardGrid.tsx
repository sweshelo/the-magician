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
  return (
    <>
      {/* 40枚分のマスを確保し、編集中もカードの大きさを一定に保つ。 */}
      <div
        className="grid h-[43rem] min-h-0 w-full max-w-[76.5rem] auto-rows-fr gap-0.5 overflow-y-auto border-y-3 border-white bg-slate-800/35 p-2 sm:gap-2 sm:p-4
          grid-cols-5 grid-rows-8 min-[32rem]:grid-cols-8 min-[32rem]:grid-rows-5 landscape:grid-cols-10 landscape:grid-rows-4"
      >
        {cards?.map((catalogId, index) => (
          <div
            key={`deck-preview-${catalogId}-${index}`}
            className="grid place-items-center [container-type:size]"
          >
            <div
              className="dnd-clickable aspect-[28/39] w-[min(100cqw,100cqh*28/39)] rounded border-2 border-slate-600"
              style={{
                backgroundImage: `url(${getImageUrl(catalogId)})`,
                backgroundSize: 'cover',
              }}
            />
          </div>
        ))}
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
