'use client';

import { NumberInput } from '@/component/interface/numberInput';
import { SettingsGroup } from '@/component/interface/settingsGroup';
import { UseFormRegister } from 'react-hook-form';
import { ExtendedRule, RoomCreatorFormParams } from '../type';
import { DEFAULT_ROOM_SETTINGS } from '../../../constants/room';

interface MaxSettingsProps {
  register: UseFormRegister<RoomCreatorFormParams>;
  /** 入力欄の初期値（省略時はルーム作成の既定値） */
  defaults?: ExtendedRule;
}

export const MaxSettings: React.FC<MaxSettingsProps> = ({
  register,
  defaults = DEFAULT_ROOM_SETTINGS.rule,
}) => {
  return (
    <SettingsGroup title="上限設定">
      <NumberInput
        label="最大ラウンド数"
        min={1}
        max={30}
        defaultValue={defaults.system.round}
        registration={register('rule.system.round', { valueAsNumber: true })}
      />
      <NumberInput
        label="1ターンあたりの時間 (秒)"
        min={15}
        max={300}
        defaultValue={defaults.system.turnTime}
        registration={register('rule.system.turnTime', { valueAsNumber: true })}
      />
    </SettingsGroup>
  );
};
