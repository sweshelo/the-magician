import { AnimatePresence, motion, useIsPresent } from 'framer-motion';
import { useCallback, useEffect, useEffectEvent } from 'react';
import { useCardsDialog } from '@/hooks/cards-dialog';
import { ICard } from '@/submodule/suit/types';
import { ProgressConfirmButton } from '@/component/ui/ProgressConfirmButton';
import { CardsDialogView } from '@/component/ui/CardsDialog';

export const CardsDialog = () => {
  const dialog = useCardsDialog();
  return (
    <AnimatePresence>
      {dialog.isOpen && <DialogContent key="cards" dialog={dialog} />}
    </AnimatePresence>
  );
};

// 閉じる間は直前のカードを表示したまま、操作と時間切れによる確定を止める。
const DialogContent = ({ dialog }: { dialog: ReturnType<typeof useCardsDialog> }) => {
  const isPresent = useIsPresent();
  const {
    cards,
    dialogTitle,
    isSelector,
    selectorId,
    count,
    closeCardsDialog,
    selection,
    setSelection,
    confirmSelection,
    timeLimit,
  } = dialog;

  const handleCardClick = useCallback(
    (card: ICard) => {
      if (isSelector) {
        setSelection(prev => [...prev.filter(c => c !== card.id), card.id].slice(-count));
      }
    },
    [count, isSelector, setSelection]
  );

  const handleTimeExpiration = () => {
    if (!isPresent) return;
    // 時間切れの場合は不足分を先頭から選択する。
    confirmSelection([
      ...selection,
      ...(cards
        ?.map(card => card.id)
        .filter(id => !selection.includes(id))
        .slice(0, count - selection.length) ?? []),
    ]);
  };

  // CSSアニメーションの終了通知が届かない場合も、選択操作で制限時間を延ばさない。
  const confirmOnTimeout = useEffectEvent(handleTimeExpiration);
  useEffect(() => {
    if (!isPresent || !isSelector || !timeLimit) return;
    const timeout = setTimeout(() => confirmOnTimeout(), timeLimit * 1000 + 100);
    return () => clearTimeout(timeout);
  }, [isPresent, isSelector, timeLimit, selectorId]);

  return (
    <div
      className="fixed inset-0 z-10 flex items-center justify-center pointer-events-none"
      inert={!isPresent}
    >
      {isSelector ? (
        <div className="absolute inset-0 bg-black/35" />
      ) : (
        <div className="absolute inset-0 pointer-events-auto" onClick={closeCardsDialog} />
      )}

      <motion.div
        role="dialog"
        aria-label={dialogTitle}
        className="flex flex-col items-center max-w-full w-full pointer-events-auto"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: 1, opacity: 1 }}
        exit={{ scaleX: 0, opacity: 0 }}
        transition={{ duration: 0.1, ease: 'easeInOut' }}
      >
        <div className="bg-slate-700 text-white px-4 py-2 rounded-t-lg font-bold -mb-px">
          {dialogTitle}
        </div>

        <CardsDialogView
          cards={cards ?? []}
          selection={selection}
          handleCardClick={handleCardClick}
        />

        {isSelector && (
          <ProgressConfirmButton
            key={selectorId}
            timeLimit={timeLimit || undefined}
            buttonText="確定"
            onConfirm={() => confirmSelection()}
            onTimeExpire={handleTimeExpiration}
            disabled={selection.length !== count}
            className="mt-4 bottom-10 z-15"
            isRunning={isPresent}
          />
        )}
      </motion.div>
    </div>
  );
};
