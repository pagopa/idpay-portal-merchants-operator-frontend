import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Reverse from './Reverse';
import FileUploadAction from '../../components/FileUploadAction/FileUploadAction';
import {
  reverseTransactionApi,
  reverseInvoicedTransactionApi,
} from '../../services/merchantService';

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useParams: () => ({ initiativeId: 'id-123' }),
    useLocation: vi.fn(),
    Navigate: ({ to }) => <div data-testid="redirect">{to}</div>,
  };
});

vi.mock('react-i18next', () => ({
  useTranslation: vi.fn(),
}));

vi.mock('../../services/merchantService', () => ({
  reverseTransactionApi: vi.fn(function reverseTransactionApi() {
    return 'reverseTransactionApi';
  }),
  reverseInvoicedTransactionApi: vi.fn(function reverseInvoicedTransactionApi() {
    return 'reverseInvoicedTransactionApi';
  }),
}));

vi.mock('./reverse.module.css', () => ({
  default: {
    uploadFileContainer: 'uploadFileContainer',
  },
}));

vi.mock('../../components/FileUploadAction/FileUploadAction', () => ({
  default: vi.fn((props) => (
    <div data-testid="file-upload-action">
      <div data-testid="title-key">{props.titleKey}</div>
      <div data-testid="subtitle-key">{props.subtitleKey}</div>
      <div data-testid="i18n-block-key">{props.i18nBlockKey}</div>
      <div data-testid="api-call">{props.apiCall?.name || 'unknown'}</div>
      <div data-testid="success-state-key">{props.successStateKey}</div>
      <div data-testid="breadcrumbs-label-key">{props.breadcrumbsLabelKey}</div>
      <div data-testid="breadcrumb-path">{props.breadcrumbsProp?.path}</div>
      <div data-testid="breadcrumb-label">{props.breadcrumbsProp?.label}</div>
      <div data-testid="manual-link">{props.manualLink}</div>
      <div data-testid="style-class">{props.styleClass}</div>
      <div data-testid="doc-number-title">{props.docNumberTitle}</div>
      <div data-testid="doc-number-insert">{props.docNumberInsert}</div>
      <div data-testid="doc-number-label">{props.docNumberLabel}</div>
    </div>
  )),
}));

describe('Reverse Component', () => {
  const mockT = vi.fn((key) => `translated_${key}`);

  beforeEach(() => {
    vi.clearAllMocks();
    useTranslation.mockReturnValue({ t: mockT });
    import.meta.env.VITE_MANUAL_LINK = 'https://manual.example.com';
  });

  describe('Transaction status', () => {
    it.each([
      ['INVOICED', reverseInvoicedTransactionApi],
      ['CAPTURED', reverseTransactionApi],
    ] as const)('should use the correct reversal API for %s', (status, apiCall) => {
      useLocation.mockReturnValue({ state: { status } });

      render(<Reverse />);

      expect(vi.mocked(FileUploadAction).mock.lastCall?.[0].apiCall).toBe(apiCall);
    });

    it.each([undefined, 'AUTHORIZED', 'CANCELLED'])('should return to purchases for %s', (status) => {
      useLocation.mockReturnValue({ state: status && { status } });

      render(<Reverse />);

      expect(screen.getByTestId('redirect')).toHaveTextContent('/id-123/gestione-acquisti');
      expect(screen.queryByTestId('file-upload-action')).not.toBeInTheDocument();
    });
  });

  describe('FileUploadAction Props', () => {
    beforeEach(() => {
      useLocation.mockReturnValue({ state: { status: 'CAPTURED' } });
    });

    it('should pass correct static props to FileUploadAction', () => {
      render(<Reverse />);

      expect(screen.getByTestId('title-key')).toHaveTextContent('pages.reverse.title');
      expect(screen.getByTestId('subtitle-key')).toHaveTextContent('pages.reverse.subtitle');
      expect(screen.getByTestId('i18n-block-key')).toHaveTextContent('pages.reverse');
      expect(screen.getByTestId('success-state-key')).toHaveTextContent('reverse');
    });

    it('should pass translated props to FileUploadAction', () => {
      render(<Reverse />);

      expect(mockT).toHaveBeenCalledWith('routes.reverse');
      expect(mockT).toHaveBeenCalledWith('pages.reverse.creditNoteTitle');
      expect(mockT).toHaveBeenCalledWith('pages.reverse.insertCreditNote');
      expect(mockT).toHaveBeenCalledWith('pages.reverse.creditNoteLabel');

      expect(screen.getByTestId('breadcrumbs-label-key')).toHaveTextContent(
        'translated_routes.reverse'
      );
      expect(screen.getByTestId('doc-number-title')).toHaveTextContent(
        'translated_pages.reverse.creditNoteTitle'
      );
      expect(screen.getByTestId('doc-number-insert')).toHaveTextContent(
        'translated_pages.reverse.insertCreditNote'
      );
      expect(screen.getByTestId('doc-number-label')).toHaveTextContent(
        'translated_pages.reverse.creditNoteLabel'
      );
    });

    it('should pass environment variable manualLink', () => {
      render(<Reverse />);

      expect(screen.getByTestId('manual-link')).toHaveTextContent('https://manual.example.com');
    });

    it('should pass correct styleClass from CSS module', () => {
      render(<Reverse />);

      expect(screen.getByTestId('style-class')).toHaveTextContent('uploadFileContainer');
    });

    it('should pass breadcrumbsProp correctly', () => {
      render(<Reverse />);

      expect(screen.getByTestId('breadcrumb-path')).toHaveTextContent('/id-123/gestione-acquisti');
      expect(screen.getByTestId('breadcrumb-label')).toHaveTextContent('translated_routes.purchaseManagement');
    });
  });

  describe('Translation calls', () => {
    it('should call translation function with correct keys', () => {
      useLocation.mockReturnValue({
        state: { status: 'INVOICED' },
      });

      render(<Reverse />);

      expect(mockT).toHaveBeenCalledWith('routes.purchaseManagement');
      expect(mockT).toHaveBeenCalledWith('routes.reverse');
      expect(mockT).toHaveBeenCalledWith('pages.reverse.creditNoteTitle');
      expect(mockT).toHaveBeenCalledWith('pages.reverse.insertCreditNote');
      expect(mockT).toHaveBeenCalledWith('pages.reverse.creditNoteLabel');
    });
  });
});
