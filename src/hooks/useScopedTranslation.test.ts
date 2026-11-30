import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useScopedTranslation } from './useScopedTranslation';

const mocks = vi.hoisted(() => ({
  hasResourceBundle: vi.fn(),
  translation: vi.fn(),
  useParams: vi.fn(),
}));

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useParams: mocks.useParams,
  };
});

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: mocks.translation,
  }),
}));

vi.mock('../locale', () => ({
  DEFAULT_LANG: 'it',
  i18n: {
    hasResourceBundle: mocks.hasResourceBundle,
  },
}));

vi.mock('../utils/constants', () => ({
  BONUS_ELETTRODOMESTICI_2025: 'bonus-elettrodomestici-2025',
  BONUS_DECODER_2026: 'bonus-decoder-2026',
  BONUS_VALORE_2027: 'bonus-valore-2027',
}));

describe('useScopedTranslation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useParams.mockReturnValue({ initiativeId: 'bonus-elettrodomestici-2025' });
    mocks.translation.mockImplementation((key: string, options?: { returnObjects?: boolean }) =>
      options?.returnObjects ? { label: `translated_${key}` } : `translated_${key}`
    );
  });

  it('uses initiative copy and config namespaces when resource bundles exist', () => {
    mocks.hasResourceBundle.mockReturnValue(true);

    const { result } = renderHook(() => useScopedTranslation());

    result.current.t('page.title');
    result.current.config('page.options');

    expect(mocks.translation).toHaveBeenNthCalledWith(1, 'page.title', {
      ns: 'bonusElettrodomestici2025/copy',
    });
    expect(mocks.translation).toHaveBeenNthCalledWith(2, 'page.options', {
      ns: 'bonusElettrodomestici2025/config',
      returnObjects: true,
    });
  });

  it('falls back to default namespaces when initiative bundles do not exist', () => {
    mocks.hasResourceBundle.mockReturnValue(false);

    const { result } = renderHook(() => useScopedTranslation());

    result.current.t('page.title');
    result.current.config('page.options');

    expect(mocks.translation).toHaveBeenNthCalledWith(1, 'page.title', {
      ns: 'default/copy',
    });
    expect(mocks.translation).toHaveBeenNthCalledWith(2, 'page.options', {
      ns: 'default/config',
      returnObjects: true,
    });
  });

  it('uses common and config namespaces for commons keys regardless of bundle existence', () => {
    mocks.hasResourceBundle.mockReturnValue(false);

    const { result } = renderHook(() => useScopedTranslation());

    result.current.t('commons.status');
    result.current.config('commons.status');

    expect(mocks.translation).toHaveBeenNthCalledWith(1, 'commons.status', {
      ns: 'common',
    });
    expect(mocks.translation).toHaveBeenNthCalledWith(2, 'commons.status', {
      ns: 'config',
      returnObjects: true,
    });
  });

  it('falls back to common namespace if specific translation is missing', () => {
    mocks.hasResourceBundle.mockReturnValue(true);
    mocks.translation.mockImplementation((key: string) => key);

    const { result } = renderHook(() => useScopedTranslation());

    result.current.t('missing.key');

    expect(mocks.translation).toHaveBeenNthCalledWith(1, 'missing.key', {
      ns: 'bonusElettrodomestici2025/copy',
    });
    expect(mocks.translation).toHaveBeenNthCalledWith(2, 'missing.key', {
      ns: 'common',
    });
  });

  it('falls back to default/config when config returns a string', () => {
    mocks.hasResourceBundle.mockReturnValue(true);
    mocks.translation.mockImplementation((key: string) => key);

    const { result } = renderHook(() => useScopedTranslation());

    result.current.config('missing.config');

    expect(mocks.translation).toHaveBeenNthCalledWith(1, 'missing.config', {
      ns: 'bonusElettrodomestici2025/config',
      returnObjects: true,
    });
    expect(mocks.translation).toHaveBeenNthCalledWith(2, 'missing.config', {
      ns: 'default/config',
      returnObjects: true,
    });
  });

  it('handles empty or falsy keys in t and config', () => {
    mocks.hasResourceBundle.mockReturnValue(true);
    mocks.translation.mockImplementation((key: string) => key);

    const { result } = renderHook(() => useScopedTranslation());

    expect(result.current.t('')).toBe('');
    expect(mocks.translation).toHaveBeenCalledWith('', { ns: 'common' });

    mocks.translation.mockClear();

    expect(result.current.config('')).toEqual({});
    expect(result.current.config(undefined as unknown as string)).toEqual({});
    expect(mocks.translation).not.toHaveBeenCalled();
  });

  it('handles missing initiativeId in route params', () => {
    mocks.useParams.mockReturnValue({});
    mocks.hasResourceBundle.mockReturnValue(false);

    const { result } = renderHook(() => useScopedTranslation());

    result.current.t('page.title');
    result.current.config('page.options');

    expect(mocks.translation).toHaveBeenNthCalledWith(1, 'page.title', {
      ns: 'default/copy',
    });
    expect(mocks.translation).toHaveBeenNthCalledWith(2, 'page.options', {
      ns: 'default/config',
      returnObjects: true,
    });
  });
});