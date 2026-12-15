import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AcceptDiscount from '../acceptDiscount/AcceptDiscount';
import SummaryAcceptDiscount from './SummaryAcceptDiscount';
import { initI18n } from '../../locale';
import { MISSING_DATA_PLACEHOLDER } from '../../utils/constants';
import { theme } from '@pagopa/mui-italia';

const mocks = vi.hoisted(() => ({
  initiativeId: 'unknown-initiative',
  navigate: vi.fn(),
  authPayment: vi.fn(),
  previewPayment: vi.fn(),
  getProducts: vi.fn(),
  setTransactionAuthorized: vi.fn(),
  trackAnalytics: vi.fn(),
}));

vi.mock('../../utils/constants', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils/constants')>()),
  BONUS_ELETTRODOMESTICI_2025: 'elettrodomestici',
  BONUS_DECODER_2026: 'decoder',
  BONUS_VALORE_2027: 'valore',
}));

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-router-dom')>()),
  useNavigate: () => mocks.navigate,
  useParams: () => ({ initiativeId: mocks.initiativeId }),
}));

vi.mock('../../services/merchantService', () => ({
  authPaymentBarCode: mocks.authPayment,
  previewPayment: mocks.previewPayment,
  getInitiativeProductsList: mocks.getProducts,
}));

vi.mock('../../services/analyticsService', () => ({
  trackAnalytics: mocks.trackAnalytics,
}));

vi.mock('../../store/utilsStore', () => ({
  utilsStore: (
    selector: (state: {
      setTransactionAuthorized: typeof mocks.setTransactionAuthorized;
    }) => unknown
  ) => selector({ setTransactionAuthorized: mocks.setTransactionAuthorized }),
}));

vi.mock('@pagopa/selfcare-common-frontend/lib', () => ({
  TitleBox: ({ title, subTitle }: { title: string; subTitle: string }) => (
    <div>
      <h1>{title}</h1>
      <p>{subTitle}</p>
    </div>
  ),
}));

vi.mock('../../components/Alert/AlertComponent', () => ({
  default: ({ isOpen, message }: { isOpen: boolean; message: string }) =>
    isOpen ? <div role="alert">{message}</div> : null,
}));

vi.mock('../../components/BreadcrumbsBox/BreadcrumbsBox', () => ({
  default: ({ items }: { items: Array<{ label: ReactNode; path: string }> }) => (
    <nav>
      {items.map(({ label, path }) => (
        <a key={path} href={path}>
          {label}
        </a>
      ))}
    </nav>
  ),
}));

const coupon = {
  trxCode: 'CODE123',
  trxDate: '2026-12-04T10:00:00Z',
  originalAmountCents: 10000,
  rewardCents: 2500,
  residualAmountCents: 7500,
  userId: 'RSSMRA80A01H501U',
  additionalProperties: { productGtin: 'GTIN', productName: 'Prodotto di prova' },
};

const product = {
  gtinCode: 'GTIN',
  productName: 'Prodotto di prova',
  fullProductName: 'Prodotto di prova',
};

let useRouterNavigate: (typeof import('react-router-dom'))['useNavigate'];

const DiscountFlow = () => {
  const navigate = useRouterNavigate();
  mocks.navigate.mockImplementation(navigate);

  return (
    <Routes>
      <Route path="/:initiativeId/accetta-buono-sconto" element={<AcceptDiscount />} />
      <Route
        path="/:initiativeId/accetta-buono-sconto/riepilogo"
        element={<SummaryAcceptDiscount />}
      />
      <Route path="/:initiativeId/gestione-acquisti" element={<h1>Gestione acquisti</h1>} />
    </Routes>
  );
};

const renderCoupon = (data: object = coupon) => {
  sessionStorage.setItem('discountCoupon', JSON.stringify(data));
  return render(<SummaryAcceptDiscount />);
};

describe('SummaryAcceptDiscount', () => {
  beforeAll(async () => {
    const router = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    useRouterNavigate = router.useNavigate;
    await initI18n(['bonusElettrodomestici2025', 'bonusDecoder2026', 'bonusValore2027']);
  });

  beforeEach(() => {
    vi.resetAllMocks();
    sessionStorage.clear();
    mocks.initiativeId = 'unknown-initiative';
    mocks.authPayment.mockResolvedValue({});
    mocks.getProducts.mockResolvedValue({ content: [product] });
  });

  it.each(['unknown-initiative', 'elettrodomestici', 'decoder'])(
    'renders the configured summary for %s',
    (initiativeId) => {
      mocks.initiativeId = initiativeId;
      renderCoupon({ ...coupon, trxEndDate: '2026-12-04T10:05:00Z' });

      expect(screen.getByRole('heading', { name: 'Riepilogo' })).toBeInTheDocument();
      expect(
        screen.getByText('Rivedi qui le informazioni di questa transazione.')
      ).toBeInTheDocument();
      expect(screen.getByText('Dati beneficiario')).toBeInTheDocument();
      expect(screen.getByText(coupon.userId)).toBeInTheDocument();
      expect(screen.getByText('Prodotto di prova')).toBeInTheDocument();
      expect(screen.getByText(coupon.trxCode)).toBeInTheDocument();
      expect(screen.getByText(/^0?4\/12\/2026$/)).toBeInTheDocument();
      expect(screen.getByText('100,00 €')).toBeInTheDocument();
      expect(screen.getByText('25,00 €')).toBeInTheDocument();
      expect(screen.getByText('75,00 €')).toBeInTheDocument();
      expect(screen.getByText('Da autorizzare')).toBeInTheDocument();
      expect(screen.queryByText('Identità verificata tramite IO')).not.toBeInTheDocument();
      expect(screen.queryByTestId('InfoIcon')).not.toBeInTheDocument();
    }
  );

  it('shows only the Bonus Valore summary fields even when other data is present in session', () => {
    mocks.initiativeId = 'valore';
    renderCoupon({ ...coupon, extendedAuthorization: false });

    expect(screen.getByText('Riepilogo buono')).toBeInTheDocument();
    expect(screen.getByText(coupon.userId)).toBeInTheDocument();
    expect(screen.getByText('Identità verificata tramite IO')).toBeInTheDocument();
    expect(screen.getByText(coupon.trxCode)).toBeInTheDocument();
    expect(screen.getByText(/^0?4\/12\/2026$/)).toBeInTheDocument();
    expect(screen.getByText('Totale della spesa')).toBeInTheDocument();
    expect(screen.getByText('Importo buono')).toBeInTheDocument();
    expect(screen.getByText('Resta da pagare')).toBeInTheDocument();
    expect(screen.getByText('100,00 €')).toBeInTheDocument();
      expect(screen.getByText('25,00 €')).toBeInTheDocument();
      expect(screen.getByText('75,00 €')).toBeInTheDocument();
    expect(screen.getByText('Da autorizzare')).toBeInTheDocument();
    expect(screen.queryByText('Prodotto')).not.toBeInTheDocument();
    expect(screen.queryByText('Prodotto di prova')).not.toBeInTheDocument();
    expect(screen.queryByText('Importo da scontare')).not.toBeInTheDocument();
    expect(screen.queryByText('Sconto')).not.toBeInTheDocument();
    expect(screen.queryByText('Spesa finale')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Accetta codice' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Accetta codice' })).toHaveAttribute(
      'href',
      '/valore/accetta-buono-sconto'
    );
  });

  it('preserves the original placeholders when there is no session data', () => {
    render(<SummaryAcceptDiscount />);
    expect(screen.getAllByText(MISSING_DATA_PLACEHOLDER)).toHaveLength(6);
    expect(screen.queryByText('Invalid Date')).not.toBeInTheDocument();
    expect(screen.queryByTestId('VerifiedIcon')).not.toBeInTheDocument();
  });

  it('preserves zero amounts and the original output for an invalid date', () => {
    renderCoupon({
      originalAmountCents: 0,
      rewardCents: 0,
      residualAmountCents: 0,
      trxDate: 'invalid',
    });
    expect(screen.getAllByText('0,00 €')).toHaveLength(3);
    expect(screen.getAllByText(MISSING_DATA_PLACEHOLDER)).toHaveLength(2);
    expect(screen.getByText('Invalid Date')).toBeInTheDocument();
  });

  it.each(['unknown-initiative', 'elettrodomestici', 'decoder'])(
    'preserves the verification warning for extended authorization in %s',
    (initiativeId) => {
      mocks.initiativeId = initiativeId;
      renderCoupon({ ...coupon, extendedAuthorization: true, trxEndDate: '2026-12-04T10:05:00Z' });
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Ricordati di verificare che il Codice Fiscale sul voucher'
      );
      expect(screen.queryByText('Identità verificata tramite IO')).not.toBeInTheDocument();
      expect(screen.queryByTestId('VerifiedIcon')).not.toBeInTheDocument();
      expect(screen.queryByTestId('InfoIcon')).not.toBeInTheDocument();
    }
  );

  it.each([false, true, undefined])(
    'shows the BE expiration date for Bonus Valore with extendedAuthorization=%s',
    (extendedAuthorization) => {
      mocks.initiativeId = 'valore';
      renderCoupon({ ...coupon, extendedAuthorization, trxEndDate: '2026-12-04T10:05:00Z' });

      expect(screen.getAllByRole('alert')).toHaveLength(1);
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Il buono sconto ha una durata di 5 minuti: è necessario autorizzare la spesa entro le 11:05 del 04/12/2026.'
      );
      expect(screen.getByTestId('InfoIcon')).toBeInTheDocument();
      expect(screen.getByTestId('InfoIcon').parentElement).toHaveStyle({
        color: theme.palette.info[850],
      });
      expect(screen.queryByTestId('WarningAmberIcon')).not.toBeInTheDocument();
      expect(screen.queryByText(/Ricordati di verificare che il Codice Fiscale/)).not.toBeInTheDocument();
    }
  );

  it.each([undefined, null, '', 'not-a-date'])(
    'does not invent an expiration date when trxEndDate is %s',
    (trxEndDate) => {
      mocks.initiativeId = 'valore';
      renderCoupon({ ...coupon, extendedAuthorization: true, trxEndDate });

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.queryByText(/Invalid Date/)).not.toBeInTheDocument();
    }
  );

  it.each([
    ['2026-12-04T10:01:00Z', '1 minuto'],
    ['2026-12-04T10:12:00Z', '12 minuti'],
    ['2026-12-04T10:05:01Z', '6 minuti'],
  ])('calculates the duration from trxDate to %s', (trxEndDate, duration) => {
    mocks.initiativeId = 'valore';
    renderCoupon({ ...coupon, trxEndDate });

    expect(screen.getByRole('alert')).toHaveTextContent(`durata di ${duration}:`);
  });

  it.each([undefined, null, '', 'not-a-date', '2026-12-04T10:05:00Z', '2026-12-04T10:06:00Z'])(
    'does not show an invalid or non-positive duration with trxDate=%s',
    (trxDate) => {
      mocks.initiativeId = 'valore';
      renderCoupon({ ...coupon, trxDate, trxEndDate: '2026-12-04T10:05:00Z' });

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    }
  );

  it('does not show an expiration notice without session data', () => {
    mocks.initiativeId = 'valore';
    render(<SummaryAcceptDiscount />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('formats the end date in Italian time across midnight and daylight saving time', () => {
    mocks.initiativeId = 'valore';
    renderCoupon({ ...coupon, trxDate: '2026-06-27T23:00:00Z', trxEndDate: '2026-06-27T23:05:00Z' });

    expect(screen.getByRole('alert')).toHaveTextContent('entro le 01:05 del 28/06/2026');
  });

  it.each(['unknown-initiative', 'elettrodomestici', 'decoder', 'valore'])(
    'shows the verified identity badge and fiscal code icon for IO authorization in %s',
    (initiativeId) => {
      mocks.initiativeId = initiativeId;
      renderCoupon({ ...coupon, extendedAuthorization: false });
      expect(screen.getByText('Identità verificata tramite IO')).toBeInTheDocument();
      expect(screen.getAllByTestId('VerifiedIcon')).toHaveLength(2);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    }
  );

  it.each(['unknown-initiative', 'elettrodomestici', 'decoder', 'valore'])(
    'authorizes %s using the original API data and clears session on success',
    async (initiativeId) => {
      mocks.initiativeId = initiativeId;
      renderCoupon();
      fireEvent.click(
        screen.getByRole('button', {
          name: initiativeId === 'valore' ? 'Accetta codice' : 'Accetta buono sconto',
        })
      );

      await waitFor(() => expect(mocks.setTransactionAuthorized).toHaveBeenCalledWith(true));
      expect(mocks.authPayment).toHaveBeenCalledWith(initiativeId, {
        trxCode: coupon.trxCode,
        amountCents: coupon.originalAmountCents,
        additionalProperties: coupon.additionalProperties,
      });
      expect(sessionStorage.getItem('discountCoupon')).toBeNull();
      expect(mocks.navigate).toHaveBeenCalledWith('/' + initiativeId + '/gestione-acquisti');
      expect(mocks.trackAnalytics).toHaveBeenCalledWith('couponAcceptanceUXConversion');
    }
  );

  it('authorizes Bonus Valore without product data', async () => {
    mocks.initiativeId = 'valore';
    renderCoupon({ trxCode: coupon.trxCode, originalAmountCents: coupon.originalAmountCents });
    fireEvent.click(screen.getByRole('button', { name: 'Accetta codice' }));
    await waitFor(() => expect(mocks.setTransactionAuthorized).toHaveBeenCalledWith(true));
    expect(mocks.authPayment).toHaveBeenCalledWith('valore', {
      trxCode: coupon.trxCode,
      amountCents: coupon.originalAmountCents,
      additionalProperties: undefined,
    });
  });

  describe.each(['unknown-initiative', 'elettrodomestici', 'decoder', 'valore'])(
    'authorization errors for %s',
    (initiativeId) => {
      it.each([
        [new Error('fail'), "Non è stato possibile finalizzare l'operazione. Riprova."],
        [
          { response: { data: { code: 'PAYMENT_NOT_FOUND_OR_EXPIRED' } } },
          'Il codice è errato o scaduto',
        ],
        [
          { response: { data: { code: 'PAYMENT_ALREADY_AUTHORIZED' } } },
          'Il codice è già stato utilizzato',
        ],
      ])('keeps the session and displays an authorization error', async (error, message) => {
        mocks.initiativeId = initiativeId;
        mocks.authPayment.mockRejectedValueOnce(error);
        const data = { ...coupon, trxEndDate: '2026-12-04T10:05:00Z' };
        renderCoupon(data);
        fireEvent.click(screen.getByRole('button', {
          name: initiativeId === 'valore' ? 'Accetta codice' : 'Accetta buono sconto',
        }));

        expect(await screen.findByText(message)).toBeInTheDocument();
        expect(JSON.parse(sessionStorage.getItem('discountCoupon')!)).toEqual(data);
        expect(mocks.navigate).not.toHaveBeenCalled();
        expect(mocks.setTransactionAuthorized).not.toHaveBeenCalled();
        expect(mocks.trackAnalytics).toHaveBeenCalledWith('couponAcceptanceError');
      });
    }
  );

  it.each(['unknown-initiative', 'elettrodomestici', 'decoder', 'valore'])(
    'keeps session data when navigating back to the form in %s',
    (initiativeId) => {
      mocks.initiativeId = initiativeId;
      renderCoupon();
      fireEvent.click(screen.getByRole('button', { name: 'Indietro' }));
      expect(mocks.navigate).toHaveBeenCalledWith('/' + initiativeId + '/accetta-buono-sconto');
      expect(JSON.parse(sessionStorage.getItem('discountCoupon')!)).toEqual(coupon);
    }
  );

  it.each(['decoder', 'valore'])(
    'preserves form, back navigation, errors, retry and confirmation for %s',
    async (initiativeId) => {
      mocks.initiativeId = initiativeId;
      const response = initiativeId === 'valore'
        ? { ...coupon, additionalProperties: undefined, trxEndDate: '2026-12-04T10:05:00Z' }
        : coupon;
      mocks.previewPayment
        .mockResolvedValueOnce(response)
        .mockResolvedValueOnce({
          ...response,
          originalAmountCents: 12000,
          residualAmountCents: 9500,
          ...(initiativeId === 'valore' && { trxEndDate: '2026-12-04T10:10:00Z' }),
        });
      render(
        <MemoryRouter initialEntries={['/' + initiativeId + '/accetta-buono-sconto']}>
          <DiscountFlow />
        </MemoryRouter>
      );

      if (initiativeId === 'decoder') {
        fireEvent.change(screen.getByRole('combobox'), {
          target: { value: product.fullProductName },
        });
        fireEvent.click(
          await screen.findByRole('option', { name: product.fullProductName }, { timeout: 3000 })
        );
      }
      fireEvent.change(screen.getByRole('textbox', { name: /^Importo/ }), {
        target: { value: '100,00' },
      });
      fireEvent.change(screen.getByRole('textbox', { name: /^Codice/ }), {
        target: { value: coupon.trxCode },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Continua' }));

      expect(await screen.findByRole('heading', { name: 'Riepilogo' })).toBeInTheDocument();
      if (initiativeId === 'valore') {
        expect(screen.getByRole('alert')).toHaveTextContent('durata di 5 minuti:');
        expect(screen.getByRole('alert')).toHaveTextContent('entro le 11:05 del 04/12/2026');
      }
      expect(mocks.previewPayment).toHaveBeenNthCalledWith(1, initiativeId, {
        ...(initiativeId === 'decoder' && {
          gtinCode: product.gtinCode,
          productName: product.productName,
        }),
        amountCents: '100,00',
        discountCode: coupon.trxCode,
      });
      const savedCoupon = sessionStorage.getItem('discountCoupon');

      fireEvent.click(screen.getByRole('button', { name: 'Indietro' }));
      expect(screen.getByRole('textbox', { name: /^Importo/ })).toHaveValue('100,00');
      expect(screen.getByRole('textbox', { name: /^Codice/ })).toHaveValue(coupon.trxCode);
      if (initiativeId === 'decoder') {
        expect(screen.getByRole('combobox')).toHaveValue(product.fullProductName);
      }
      expect(sessionStorage.getItem('discountCoupon')).toBe(savedCoupon);

      fireEvent.change(screen.getByRole('textbox', { name: /^Importo/ }), {
        target: { value: '120,00' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Continua' }));
      expect(await screen.findByText('120,00 €')).toBeInTheDocument();
      if (initiativeId === 'valore') {
        expect(screen.getByRole('alert')).toHaveTextContent('durata di 10 minuti:');
        expect(screen.getByRole('alert')).toHaveTextContent('entro le 11:10 del 04/12/2026');
      }
      expect(mocks.previewPayment).toHaveBeenNthCalledWith(2, initiativeId, {
        ...(initiativeId === 'decoder' && {
          gtinCode: product.gtinCode,
          productName: product.productName,
        }),
        amountCents: '120,00',
        discountCode: coupon.trxCode,
      });

      const confirmLabel = initiativeId === 'valore' ? 'Accetta codice' : 'Accetta buono sconto';
      const savedAfterEdit = sessionStorage.getItem('discountCoupon');
      mocks.authPayment.mockRejectedValueOnce(new Error('temporary error'));
      fireEvent.click(screen.getByRole('button', { name: confirmLabel }));
      expect(await screen.findByText(
        "Non è stato possibile finalizzare l'operazione. Riprova."
      )).toBeInTheDocument();
      expect(sessionStorage.getItem('discountCoupon')).toBe(savedAfterEdit);
      expect(mocks.setTransactionAuthorized).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole('button', { name: confirmLabel }));
      expect(await screen.findByRole('heading', { name: 'Gestione acquisti' })).toBeInTheDocument();
      expect(mocks.authPayment).toHaveBeenCalledTimes(2);
      expect(mocks.authPayment).toHaveBeenLastCalledWith(initiativeId, {
        trxCode: coupon.trxCode,
        amountCents: 12000,
        additionalProperties: response.additionalProperties,
      });
      expect(sessionStorage.getItem('discountCoupon')).toBeNull();
      expect(mocks.setTransactionAuthorized).toHaveBeenCalledWith(true);
      expect(mocks.trackAnalytics).toHaveBeenCalledWith('couponAcceptanceError');
      expect(mocks.trackAnalytics).toHaveBeenCalledWith('couponAcceptanceUXConversion');
    }
  );
});
