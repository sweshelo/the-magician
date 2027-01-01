'use client';

import { useRef, useCallback, useState } from 'react';
import { useTimer as useTimerHook } from 'react-timer-hook';
import { TimerContext, TimerContextType, TimerProviderProps } from './hooks';

const getExpiryTimestamp = (seconds: number) => new Date(Date.now() + Math.round(seconds * 1000));

export const TimerProvider = ({ children, initialTime = 60 }: TimerProviderProps) => {
  // 残り時間の同期や一時停止では、ターン開始時の持ち時間を変えない。
  const [maxTime, setMaxTime] = useState(initialTime);
  // タイマー開始時刻
  const startTimeRef = useRef<number | null>(null);
  // 開始時の残り秒数
  const startSecondsRef = useRef<number>(initialTime);
  // 一時停止時の残り秒数
  const pausedSecondsRef = useRef<number | null>(null);
  // タイムアウトコールバック
  const onExpireRef = useRef<(() => void) | null>(null);
  const expireFiredRef = useRef(false);

  const setOnExpire = useCallback((callback: (() => void) | null) => {
    onExpireRef.current = callback;
    expireFiredRef.current = false;
  }, []);

  const handleExpire = useCallback(() => {
    if (onExpireRef.current && !expireFiredRef.current) {
      expireFiredRef.current = true;
      onExpireRef.current();
    }
  }, []);

  const { totalSeconds, totalMilliseconds, isRunning, restart } = useTimerHook({
    expiryTimestamp: getExpiryTimestamp(initialTime),
    autoStart: false,
    interval: 100,
    onExpire: handleExpire,
  });

  const resetWithDuration = useCallback(
    (seconds: number) => {
      setMaxTime(seconds);
      startTimeRef.current = null;
      startSecondsRef.current = seconds;
      pausedSecondsRef.current = seconds;
      restart(getExpiryTimestamp(seconds), false);
    },
    [restart]
  );

  const resetTimer = useCallback(() => resetWithDuration(maxTime), [maxTime, resetWithDuration]);

  const resumeTimer = useCallback(() => {
    const secondsToUse = pausedSecondsRef.current ?? maxTime;
    startTimeRef.current = Date.now();
    startSecondsRef.current = secondsToUse;
    pausedSecondsRef.current = null;
    restart(getExpiryTimestamp(secondsToUse), true);
  }, [maxTime, restart]);

  const pauseTimer = useCallback(() => {
    // 開始時刻から経過時間を計算して残り時間を求める
    if (startTimeRef.current !== null) {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      const remaining = Math.max(0, startSecondsRef.current - elapsed);
      startTimeRef.current = null;
      pausedSecondsRef.current = remaining;
      restart(getExpiryTimestamp(remaining), false);
    } else {
      // タイマーがまだ開始されていない場合
      pausedSecondsRef.current = pausedSecondsRef.current ?? maxTime;
      restart(getExpiryTimestamp(pausedSecondsRef.current), false);
    }
  }, [maxTime, restart]);

  const endTurn = useCallback(() => {
    startTimeRef.current = null;
    startSecondsRef.current = 0;
    pausedSecondsRef.current = null;
    restart(new Date(), false);
  }, [restart]);

  // 残り時間を外部から設定（サーバー同期用）
  const setRemainingTime = useCallback(
    (seconds: number) => {
      const clampedSeconds = Math.max(0, seconds);
      startTimeRef.current = Date.now();
      startSecondsRef.current = clampedSeconds;
      pausedSecondsRef.current = clampedSeconds;
      restart(getExpiryTimestamp(clampedSeconds), isRunning);
    },
    [restart, isRunning]
  );

  const value: TimerContextType = {
    totalSeconds,
    totalMilliseconds,
    maxTime,
    isRunning,
    pauseTimer,
    resumeTimer,
    resetTimer,
    endTurn,
    setRemainingTime,
    resetWithDuration,
    setOnExpire,
  };

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
};
