'use client';

import { NumberInput } from '@/component/interface/numberInput';
import { SettingsGroup } from '@/component/interface/settingsGroup';
import { UseFormRegister } from 'react-hook-form';
import { ExtendedRule, RoomCreatorFormParams } from '../type';
import { DEFAULT_ROOM_SETTINGS } from '../../../constants/room';

interface DrawSettingsProps {
  register: UseFormRegister<RoomCreatorFormParams>;
  /** 入力欄の初期値（省略時はルーム作成の既定値） */
  defaults?: ExtendedRule;
}

export const DrawSettings: React.FC<DrawSettingsProps> = ({
  register,
  defaults = DEFAULT_ROOM_SETTINGS.rule,
}) => {
  return (
    <SettingsGroup title="ドロー設定">
      <NumberInput
        label="ターン開始時のドロー枚数"
        min={1}
        max={5}
        defaultValue={defaults.system.draw.top}
        registration={register('rule.system.draw.top', { valueAsNumber: true })}
      />
      <NumberInput
        label="オーバーライド"
        description="オーバーライドした際のドロー枚数"
        min={0}
        max={5}
        defaultValue={defaults.system.draw.override}
        registration={register('rule.system.draw.override', { valueAsNumber: true })}
      />
      <NumberInput
        label="マリガン枚数"
        min={0}
        max={10}
        defaultValue={defaults.system.draw.mulligan}
        registration={register('rule.system.draw.mulligan', { valueAsNumber: true })}
      />
    </SettingsGroup>
  );
};
