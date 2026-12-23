import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAlertsCleaner } from './useAlertsCleaner';

describe('useAlertsCleaner', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('restarts the five seconds only for the repeated alert', () => {
    const { result } = renderHook(() => useAlertsCleaner());
    const setAlertsList = vi.fn();
    result.current.alertsCleaner({ keysToRemove: ['genericError', 'capture'], setAlertsList });
    vi.advanceTimersByTime(3000);
    result.current.alertsCleaner({ keysToRemove: ['genericError'], setAlertsList });

    vi.advanceTimersByTime(2000);
    expect(setAlertsList).toHaveBeenCalledTimes(1);
    const alerts = { genericError: { isOpen: true }, capture: { isOpen: true } };
    expect(setAlertsList.mock.calls[0][0](alerts)).toEqual({ ...alerts, capture: { isOpen: false } });

    vi.advanceTimersByTime(2999);
    expect(setAlertsList).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    expect(setAlertsList).toHaveBeenCalledTimes(2);
    expect(setAlertsList.mock.calls[1][0](alerts)).toEqual({ ...alerts, genericError: { isOpen: false } });
  });

  it('cancels all pending timers on unmount', () => {
    const { result, unmount } = renderHook(() => useAlertsCleaner());
    const setAlertsList = vi.fn();
    result.current.alertsCleaner({ keysToRemove: ['genericError', 'cancel'], setAlertsList });
    unmount();
    vi.advanceTimersByTime(5000);
    expect(setAlertsList).not.toHaveBeenCalled();
  });
});
