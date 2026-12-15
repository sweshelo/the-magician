'use client';

import { NumberInput } from '@/component/interface/numberInput';
import { SettingsGroup } from '@/component/interface/settingsGroup';
import { Toggle } from '@/component/interface/toggle';
import { UseFormRegister } from 'react-hook-form';
import { ExtendedRule, RoomCreatorFormParams } from '../type';
import { DEFAULT_ROOM_SETTINGS } from '../../../constants/room';

interface CpSettingsProps {
  register: UseFormRegister<RoomCreatorFormParams>;
  /** 入力欄の初期値（省略時はルーム作成の既定値） */
  defaults?: ExtendedRule;
}

export const CpSettings: React.FC<CpSettingsProps> = ({
  register,
  defaults = DEFAULT_ROOM_SETTINGS.rule,
}) => {
  return (
    <SettingsGroup title="CP設定">
      <NumberInput
        label="初期CP"
        description="ゲーム開始時のCP"
        min={0}
        max={10}
        defaultValue={defaults.system.cp.init}
        registration={register('rule.system.cp.init', { valueAsNumber: true })}
      />
      <NumberInput
        label="ターンごとのCP増加量"
        description="ターン開始時に増加するCP (総増加量: 初期値 + ラウンド数 × 増加量 ≦ 最大値)"
        min={0}
        max={5}
        defaultValue={defaults.system.cp.increase}
        registration={register('rule.system.cp.increase', { valueAsNumber: true })}
      />
      <NumberInput
        label="CP最大値"
        description="ターン開始時に増加するCPの最大値"
        min={1}
        max={20}
        defaultValue={defaults.system.cp.max}
        registration={register('rule.system.cp.max', { valueAsNumber: true })}
      />
      <NumberInput
        label="CP上限"
        description="ストック可能なCPの最大値"
        min={1}
        max={20}
        defaultValue={defaults.system.cp.ceil}
        registration={register('rule.system.cp.ceil', { valueAsNumber: true })}
      />
      <Toggle
        label="CPの持ち越し"
        description="未使用のCPを次のラウンドに持ち越せるようにする"
        registration={register('rule.system.cp.carryover')}
        defaultChecked={defaults.system.cp.carryover}
      />
    </SettingsGroup>
  );
};
