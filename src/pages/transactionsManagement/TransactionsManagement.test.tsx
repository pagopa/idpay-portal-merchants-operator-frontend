import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { initI18n } from '../../locale';
import { utilsStore } from '../../store/utilsStore';
import { trackAnalytics } from '../../services/analyticsService';
import * as service from '../../services/merchantService';
import { useInitiativeStatusAction } from '../../hooks/useInitiativeStatusAction';
import type { PointOfSaleTransactionDTO } from '../../api/generated/data-contracts';
import ROUTES from '../../routes';
import Refund from '../refund/Refund';
import ModifyDocument from '../modifyDocument/ModifyDocument';
import Reverse from '../reverse/Reverse';
import TransactionsManagement from './TransactionsManagement';

vi.mock('@pagopa/mui-italia', async () => ({
  theme: (await import('@mui/material/styles')).createTheme(),
  SingleFileInput: () => null,
  ButtonNaked: ({ onClick, children }) => <button onClick={onClick}>{children}</button>,
}));
vi.mock('../../utils/constants', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils/constants')>()),
  BONUS_ELETTRODOMESTICI_2025: 'appliances',
  BONUS_DECODER_2026: 'decoder',
  BONUS_VALORE_2027: 'value',
}));
vi.mock('@pagopa/selfcare-common-frontend/lib/locale/locale-utils', async () => ({
  default: (await import('i18next')).createInstance(),
}));
vi.mock('@pagopa/selfcare-common-frontend/lib', () => ({
  TitleBox: ({ title, subTitle }) => (
    <>
      <h1>{title}</h1>
      <p>{subTitle}</p>
    </>
  ),
}));
vi.mock('../../hooks/useInitiativeStatusAction', () => ({ useInitiativeStatusAction: vi.fn() }));
vi.mock('jwt-decode', () => ({ jwtDecode: () => ({ point_of_sale_id: 'pos' }) }));
vi.mock('../../services/analyticsService', () => ({ trackAnalytics: vi.fn() }));
vi.mock('../../services/merchantService', () => ({
  getPointOfSaleTransactions: vi.fn(),
  capturePayment: vi.fn(),
  deleteTransactionInProgress: vi.fn(),
  getPreviewPdf: vi.fn(),
  downloadInvoiceFileApi: vi.fn(),
  invoiceTransactionApi: vi.fn(),
  updateInvoiceTransactionApi: vi.fn(),
  reverseTransactionApi: vi.fn(),
  reverseInvoicedTransactionApi: vi.fn(),
}));
vi.mock('../../components/DynamicTable/DynamicTable', () => ({
  DynamicTable: ({ rows, columnsDef, onPaginationModelChange, onSortModelChange, emptyText, isLoading }) => (
    <div>
      {!rows.length && !isLoading && emptyText}
      {rows.map((row) => (
        <button key={row.id} data-residual={row[columnsDef.find(c => c.field === 'residualAmountCents')?.field]} onClick={() => row.action.onClick(row)}>
          {row.status}
        </button>
      ))}
      <button onClick={() => onPaginationModelChange({ page: 1, pageSize: 10 })}>Next</button>
      <button onClick={() => onSortModelChange([{ field: 'status', sort: 'asc' }])}>Sort</button>
    </div>
  ),
}));

const statuses: PointOfSaleTransactionDTO['status'][] = [
  'AUTHORIZED',
  'CAPTURED',
  'INVOICED',
  'REWARDED',
  'CANCELLED',
  'REFUNDED',
  'REVOKED',
];
const content: PointOfSaleTransactionDTO[] = statuses.map((status) => ({
  id: status,
  status,
  trxCode: 'DISCOUNT',
  trxChargeDate: '2026-01-01T10:00:00Z',
  additionalProperties: { productName: 'TV', productGtin: '123' },
  authorizedAmountCents: 900,
  residualAmountCents: 500,
  ...(status === 'INVOICED' && { rewardBatchTrxStatus: 'TO_CHECK' as const }),
  invoiceFile: { docNumber: 'DOC12', filename: 'document.pdf' },
}));

function Destination() {
  const { pathname, state } = useLocation();
  return (
    <div>
      {pathname} {state?.status}
    </div>
  );
}

function renderPage(initiativeId = 'init') {
  return render(
    <MemoryRouter initialEntries={['/' + initiativeId + '/gestione-acquisti']}>
      <Routes>
        <Route path={ROUTES.BUY_MANAGEMENT} element={<TransactionsManagement />} />
        <Route path={ROUTES.MODIFY_DOCUMENT} element={<ModifyDocument />} />
        <Route path={ROUTES.REFUND} element={<Refund />} />
        <Route path={ROUTES.REVERSE} element={<Reverse />} />
        <Route path="*" element={<Destination />} />
      </Routes>
    </MemoryRouter>
  );
}

async function openTransaction(status: string) {
  renderPage();
  fireEvent.click(await screen.findByText(status));
  return within(screen.getByTestId('detail-drawer'));
}

describe('TransactionsManagement', () => {
  beforeAll(async () => {
    await initI18n(['bonusElettrodomestici2025', 'bonusDecoder2026', 'bonusValore2027']);
  });
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useInitiativeStatusAction).mockReturnValue({ isActionPermitted: true });
    vi.mocked(service.getPointOfSaleTransactions).mockResolvedValue({ content, totalElements: 21 });
    utilsStore.setState({
      transactionAuthorized: false,
      refundUpload: false,
      reverseUpload: false,
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([
    ['appliances', 'Bonus Elettrodomestici', false],
    ['decoder', 'Bonus Decoder', true],
    ['value', 'Bonus Valore', false],
    ['unknown-initiative', 'Bonus Default', true],
  ] as const)('combines purchase and refund filters for %s', async (initiative, name, revoked) => {
    renderPage(initiative);
    await screen.findByText('CAPTURED');
    expect(screen.getByText(new RegExp(name))).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole('combobox'));
    const options = (await screen.findAllByRole('option')).map((option) => option.textContent);
    expect(options.sort()).toEqual(
      [
        'Da autorizzare',
        'Fattura da caricare',
        'Annullato',
        'Stornato',
        'Rimborso richiesto',
        'Preso in carico',
        ...(revoked ? ['Decaduta'] : []),
      ].sort()
    );
  });

  it.each(['decoder', 'unknown-initiative'])(
    'sends REVOKED when filtering by Decaduta for %s',
    async (initiative) => {
      renderPage(initiative);
      await screen.findByText('CAPTURED');
      fireEvent.mouseDown(screen.getByRole('combobox'));
      fireEvent.click(await screen.findByRole('option', { name: 'Decaduta' }));
      fireEvent.click(screen.getByTestId('apply-filters-test'));
      expect(service.getPointOfSaleTransactions).toHaveBeenLastCalledWith(
        initiative,
        'pos',
        expect.objectContaining({ status: 'REVOKED', page: 0 })
      );
    }
  );

  it('lists all statuses together, paginates, applies filters and clears an empty result', async () => {
    renderPage();
    await screen.findByText('INVOICED');
    statuses.forEach((status) => expect(screen.getByText(status)).toBeInTheDocument());
    expect(service.getPointOfSaleTransactions).toHaveBeenCalledTimes(1);
    expect(service.getPointOfSaleTransactions).toHaveBeenCalledWith('init', 'pos', {
      size: expect.any(Number),
      page: 0,
      sort: 'trxChargeDate,desc',
    });
    fireEvent.click(screen.getByText('Next'));
    expect(service.getPointOfSaleTransactions).toHaveBeenLastCalledWith(
      'init',
      'pos',
      expect.objectContaining({ page: 1 })
    );
    fireEvent.change(screen.getByLabelText('Cerca per GTIN'), { target: { value: '123' } });
    fireEvent.mouseDown(screen.getByRole('combobox'));
    fireEvent.click(await screen.findByRole('option', { name: 'Preso in carico' }));
    vi.mocked(service.getPointOfSaleTransactions).mockResolvedValueOnce({ content: [], totalElements: 0 });
    fireEvent.click(screen.getByTestId('apply-filters-test'));
    await screen.findByText('Non ci sono transazioni per questa iniziativa');
    expect(service.getPointOfSaleTransactions).toHaveBeenLastCalledWith('init', 'pos', {
      page: 0,
      size: 10,
      sort: 'trxChargeDate,desc',
      status: 'INVOICED',
      productGtin: '123',
    });
    fireEvent.click(screen.getByTestId('reset-filters-test'));
    await screen.findByText('AUTHORIZED');
    fireEvent.click(screen.getByText('Sort'));
    expect(service.getPointOfSaleTransactions).toHaveBeenLastCalledWith('init', 'pos', {
      page: 0,
      size: 10,
      sort: 'status,asc',
    });
  });

  it.each(['REWARDED', 'REVOKED', 'REFUNDED', 'CANCELLED'])(
    'opens %s without actions',
    async (status) => {
      const drawer = await openTransaction(status);
      expect(drawer.queryByTestId('buttons-box')).toBeNull();
      expect(drawer.queryByText('Stato verifica')).toBeNull();
      if (status === 'CANCELLED') {
        expect(drawer.queryByText('document.pdf')).toBeNull();
      } else {
        expect(
          drawer.getByText(status === 'REFUNDED' ? 'Nota di credito' : 'Fattura')
        ).toBeInTheDocument();
        expect(drawer.getByText('DOC12')).toBeInTheDocument();
        expect(drawer.getByText('document.pdf')).toBeInTheDocument();
      }
    }
  );

  it.each([
    ['value', 'AUTHORIZED', 0],
    ['value', 'INVOICED', 0],
    ['appliances', 'REFUNDED', 500],
    ['decoder', 'REVOKED', 500],
  ] as const)('uses the residual amount in the table and drawer for %s / %s', async (initiative, status, residualAmountCents) => {
    vi.mocked(service.getPointOfSaleTransactions).mockResolvedValueOnce({
      content: [{ ...content.find(row => row.status === status), residualAmountCents }],
      totalElements: 1,
    });
    renderPage(initiative);
    const row = await screen.findByText(status);
    expect(row).toHaveAttribute('data-residual', String(residualAmountCents));
    fireEvent.click(row);
    const drawer = within(screen.getByTestId('detail-drawer'));
    expect(drawer.getByText(residualAmountCents === 0 ? '0,00\u20ac' : '5,00\u20ac')).toBeInTheDocument();
    expect(drawer.queryByText('9,00\u20ac')).toBeNull();
    if (initiative === 'value') {
      expect(drawer.getByText('Differenza')).toBeInTheDocument();
      expect(drawer.getByText('Importo del buono')).toBeInTheDocument();
      expect(drawer.queryByText('Prodotto')).toBeNull();
      expect(drawer.queryByText('Codice GTIN/EAN')).toBeNull();
    }
  });

  it('does not replace a missing residual amount with the authorized amount', async () => {
    vi.mocked(service.getPointOfSaleTransactions).mockResolvedValueOnce({
      content: [{ id: 'missing', status: 'INVOICED', authorizedAmountCents: 900 }],
      totalElements: 1,
    });
    const drawer = await openTransaction('INVOICED');
    expect(screen.getByText('INVOICED')).not.toHaveAttribute('data-residual');
    expect(drawer.queryByText('9,00\u20ac')).toBeNull();
  });

  it('shows verification, residual amount and invoice details before editing', async () => {
    const drawer = await openTransaction('INVOICED');
    expect(drawer.getByText('Da esaminare')).toBeInTheDocument();
    expect(drawer.getByText('5,00\u20ac')).toBeInTheDocument();
    expect(drawer.getByText('Numero fattura')).toBeInTheDocument();
    fireEvent.click(drawer.getByText('Modifica documento'));
    expect(screen.getByRole('textbox')).toHaveValue('DOC12');
  });

  it('opens the edit page even if the invoice number is missing', async () => {
    vi.mocked(service.getPointOfSaleTransactions).mockResolvedValueOnce({
      content: [{ id: 'to-edit', status: 'INVOICED' }],
      totalElements: 1,
    });
    const drawer = await openTransaction('INVOICED');
    fireEvent.click(drawer.getByText('Modifica documento'));
    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  it('starts the invoice upload for a captured payment', async () => {
    const drawer = await openTransaction('CAPTURED');
    expect(drawer.getByText('DISCOUNT_preautorizzazione.pdf')).toBeInTheDocument();
    expect(drawer.queryByText('DOC12')).toBeNull();
    fireEvent.click(drawer.getByText('Carica la fattura'));
    expect(screen.getByRole('textbox', { name: /Numero della fattura/ })).toHaveValue('');
    expect(trackAnalytics).toHaveBeenCalledWith('UXLoadInvoiceStartFlow');
  });

  it.each([
    ['CAPTURED', 'Carica la fattura', 'invoiceTransactionApi'],
    ['INVOICED', 'Modifica documento', 'updateInvoiceTransactionApi'],
    ['CAPTURED', 'Storna', 'reverseTransactionApi'],
    ['INVOICED', 'Storna', 'reverseInvoicedTransactionApi'],
  ] as const)('completes %s / %s and returns to the list via %s', async (status, action, api) => {
    const drawer = await openTransaction(status);
    fireEvent.click(drawer.getByText(action));
    if (action === 'Storna' && status === 'CAPTURED') {
      fireEvent.click(within(screen.getByTestId('iban-modal-content')).getByText('Storna'));
    }
    expect(service.getPointOfSaleTransactions).toHaveBeenCalledTimes(1);
    const label = action === 'Storna' ? /Numero della nota di credito/ : /Numero della fattura/;
    fireEvent.change(screen.getByRole('textbox', { name: label }), { target: { value: 'DOC34' } });
    const file = new File(['test'], 'document.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByTestId('upload-input-test'), { target: { files: [file] } });
    fireEvent.click(screen.getByTestId('continue-btn-test'));

    expect(await screen.findByText('Richiesta inviata correttamente.')).toBeInTheDocument();
    expect(service[api]).toHaveBeenCalledWith('init', status, file, 'DOC34');
    expect(service.getPointOfSaleTransactions).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('heading', { name: 'Gestione acquisti' })).toBeInTheDocument();
    if (api === 'invoiceTransactionApi') {
      expect(trackAnalytics).toHaveBeenCalledWith('loadInvoiceUXSuccess');
    } else {
      expect(trackAnalytics).not.toHaveBeenCalledWith('loadInvoiceUXSuccess');
    }
  });

  it.each(['Conferma pagamento', 'Annulla transazione'])('refreshes after %s', async (label) => {
    const drawer = await openTransaction('AUTHORIZED');
    fireEvent.click(drawer.getByText(label));
    fireEvent.click(screen.getByText('Conferma'));
    await waitFor(() => expect(service.getPointOfSaleTransactions).toHaveBeenCalledTimes(2));
    if (label === 'Conferma pagamento') {
      expect(service.capturePayment).toHaveBeenCalledWith('init', { trxCode: 'DISCOUNT' });
      expect(trackAnalytics).toHaveBeenCalledWith('couponPaymentUXSuccess');
    } else {
      expect(service.deleteTransactionInProgress).toHaveBeenCalledWith('init', 'AUTHORIZED');
    }
    expect(screen.getByTestId('alert')).toHaveClass('MuiAlert-standardSuccess');
  });

  it.each(['Conferma pagamento', 'Annulla transazione'])('closes the modal while the list reloads after %s', async (label) => {
    const drawer = await openTransaction('AUTHORIZED');
    vi.mocked(service.getPointOfSaleTransactions).mockImplementationOnce(() => new Promise(() => {}));
    fireEvent.click(drawer.getByText(label));
    fireEvent.click(screen.getByText('Conferma'));

    await waitFor(() => expect(service.getPointOfSaleTransactions).toHaveBeenCalledTimes(2));
    expect(screen.queryByTestId('iban-modal-content')).toBeNull();
  });

  it.each([
    ['Conferma pagamento', 'capturePayment', /confermare la transazione/],
    ['Annulla transazione', 'deleteTransactionInProgress', /annullare la transazione/],
  ] as const)('clears the previous error after retrying %s successfully', async (label, api, error) => {
    vi.mocked(service[api]).mockRejectedValueOnce(new Error());
    const drawer = await openTransaction('AUTHORIZED');
    fireEvent.click(drawer.getByText(label));
    fireEvent.click(screen.getByText('Conferma'));
    expect(await screen.findByText(error)).toBeInTheDocument();

    fireEvent.click(screen.getByText(label));
    fireEvent.click(screen.getByText('Conferma'));
    await waitFor(() => expect(service.getPointOfSaleTransactions).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText(error)).toBeNull());
    expect(screen.getByTestId('alert')).toHaveClass('MuiAlert-standardSuccess');
  });

  it('reopens the drawer with an error when capture fails', async () => {
    vi.mocked(service.capturePayment).mockRejectedValueOnce(new Error());
    const drawer = await openTransaction('AUTHORIZED');
    fireEvent.click(drawer.getByText('Conferma pagamento'));
    fireEvent.click(screen.getByText('Conferma'));
    expect(await screen.findByText(/confermare la transazione/)).toBeInTheDocument();
    expect(screen.getByTestId('buttons-box')).toBeInTheDocument();
  });

  it('reopens the drawer and keeps the list if cancellation fails', async () => {
    vi.mocked(service.deleteTransactionInProgress).mockRejectedValueOnce(new Error());
    const drawer = await openTransaction('AUTHORIZED');
    fireEvent.click(drawer.getByText('Annulla transazione'));
    fireEvent.click(screen.getByText('Conferma'));
    expect(await screen.findByText(/annullare la transazione/)).toBeInTheDocument();
    expect(screen.getByTestId('buttons-box')).toBeInTheDocument();
    expect(service.getPointOfSaleTransactions).toHaveBeenCalledTimes(1);
  });

  it('keeps operations disabled for closed initiatives', async () => {
    vi.mocked(useInitiativeStatusAction).mockReturnValue({ isActionPermitted: false });
    const drawer = await openTransaction('INVOICED');
    expect(drawer.getByText('Storna')).toBeDisabled();
    expect(drawer.getByText('Modifica documento')).toBeDisabled();
    expect(screen.getByText('Accetta buono sconto')).toBeDisabled();
  });

  it.each(['refundUpload', 'reverseUpload'] as const)('consumes %s only once', async (key) => {
    utilsStore.setState({ [key]: true });
    const page = renderPage();
    expect(await screen.findByText('Richiesta inviata correttamente.')).toBeInTheDocument();
    expect(utilsStore.getState()[key]).toBe(false);
    expect(trackAnalytics).not.toHaveBeenCalled();
    page.unmount();
    renderPage();
    await screen.findByText('CAPTURED');
    expect(screen.queryByTestId('alert')).toBeNull();
  });

  it('shows the authorization confirmation once after accepting a coupon', async () => {
    utilsStore.setState({ transactionAuthorized: true });
    renderPage();
    expect(await screen.findByText(/operazione .* andata a buon fine/)).toBeInTheDocument();
    expect(utilsStore.getState().transactionAuthorized).toBe(false);
  });

  it('returns to the same drawer without submitting if the operator backs out of reversal', async () => {
    const drawer = await openTransaction('CAPTURED');
    fireEvent.click(drawer.getByText('Storna'));
    fireEvent.click(within(screen.getByTestId('iban-modal-content')).getByText('Indietro'));
    expect(screen.getByText('Carica la fattura')).toBeInTheDocument();
    expect(screen.queryByTestId('upload-input-test')).toBeNull();
    expect(service.reverseTransactionApi).not.toHaveBeenCalled();
  });

  it('opens discount acceptance and tracks the start of the flow', async () => {
    renderPage();
    await screen.findByText('AUTHORIZED');
    fireEvent.click(screen.getByText('Accetta buono sconto'));
    expect(screen.getByText('/init/accetta-buono-sconto')).toBeInTheDocument();
    expect(trackAnalytics).toHaveBeenCalledWith('couponAcceptanceUXStartFlow');
  });

  it('shows a list error if the service fails', async () => {
    vi.mocked(service.getPointOfSaleTransactions).mockRejectedValueOnce(new Error());
    renderPage();
    expect(await screen.findByText(/recuperare le transazioni/)).toBeInTheDocument();
  });

  it('uses the preview endpoint only for pending documents', async () => {
    vi.mocked(service.getPreviewPdf).mockRejectedValueOnce(new Error());
    const drawer = await openTransaction('AUTHORIZED');
    fireEvent.click(drawer.getByText('DISCOUNT_preautorizzazione.pdf'));
    expect(service.getPreviewPdf).toHaveBeenCalledWith('init', 'AUTHORIZED');
    expect(await screen.findByText(/errore nel download del PDF/)).toBeInTheDocument();
  });

  it('reports an invoice download error with translated title and description', async () => {
    vi.mocked(service.downloadInvoiceFileApi).mockResolvedValueOnce({ invoiceUrl: '' });
    const drawer = await openTransaction('REFUNDED');
    fireEvent.click(drawer.getByText('document.pdf'));
    expect(service.downloadInvoiceFileApi).toHaveBeenCalledWith('init', 'pos', 'REFUNDED');
    expect(await screen.findByText('Errore download file')).toBeInTheDocument();
    expect(screen.getByText(/scaricare il documento/)).toBeInTheDocument();
  });

  it.each([
    ['INVOICED', 'document.pdf'],
    ['AUTHORIZED', 'DISCOUNT_preautorizzazione.pdf'],
    ['CAPTURED', 'DISCOUNT_preautorizzazione.pdf'],
  ])('downloads the expected document for %s', async (status, filename) => {
    vi.mocked(service.getPreviewPdf).mockResolvedValue({ data: btoa('pdf') });
    vi.mocked(service.downloadInvoiceFileApi).mockResolvedValue({
      invoiceUrl: 'https://example.test/invoice',
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, blob: async () => new Blob() }));
    const click = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      click(this.download);
    });
    const createUrl = vi.fn(() => 'blob:invoice');
    vi.stubGlobal(
      'URL',
      class extends URL {
        static createObjectURL = createUrl;
        static revokeObjectURL = vi.fn();
      }
    );
    const drawer = await openTransaction(status);
    fireEvent.click(drawer.getByText(filename));
    await waitFor(() => expect(click).toHaveBeenCalledWith(filename));
    expect(service.getPreviewPdf).toHaveBeenCalledTimes(status === 'INVOICED' ? 0 : 1);
    expect(service.downloadInvoiceFileApi).toHaveBeenCalledTimes(status === 'INVOICED' ? 1 : 0);
  });
});
