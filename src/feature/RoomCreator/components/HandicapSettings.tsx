'use client';

import { SettingsGroup } from '@/component/interface/settingsGroup';
import { Toggle } from '@/component/interface/toggle';
import { UseFormRegister } from 'react-hook-form';
import { ExtendedRule, RoomCreatorFormParams } from '../type';
import { DEFAULT_ROOM_SETTINGS } from '../../../constants/room';

interface HandicapSettingsProps {
  register: UseFormRegister<RoomCreatorFormParams>;
  /** 入力欄の初期値（省略時はルーム作成の既定値） */
  defaults?: ExtendedRule;
}

export const HandicapSettings: React.FC<HandicapSettingsProps> = ({
  register,
  defaults = DEFAULT_ROOM_SETTINGS.rule,
}) => {
  return (
    <SettingsGroup title="ハンディキャップ設定">
      <Toggle
        label="先攻1ターン目のドローを無効にする"
        registration={register('rule.system.handicap.draw')}
        defaultChecked={defaults.system.handicap.draw}
      />
      <Toggle
        label="先攻1ターン目の攻撃を禁止する"
        registration={register('rule.system.handicap.attack')}
        defaultChecked={defaults.system.handicap.attack}
      />
      <Toggle
        label="先攻1ターン目のCP増加を無効にする"
        registration={register('rule.system.handicap.cp')}
        defaultChecked={defaults.system.handicap.cp}
      />
    </SettingsGroup>
  );
};
