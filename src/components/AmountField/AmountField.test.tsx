import '@testing-library/jest-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AmountField } from './AmountField';

describe('AmountField', () => {
  const onChangeMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders with label, empty initial value when undefined, and custom input class', () => {
    render(
      <AmountField
        placeholder="Amount"
        value={undefined as unknown as string}
        error=""
        onChange={onChangeMock}
        field="amountCents"
      />
    );

    const input = screen.getByLabelText(/Amount/i);
    expect(input).toBeInTheDocument();
    expect(input).toHaveValue('');
    expect(input).toHaveClass('name:amountCents-field');
  });

  it('displays error state and helper text when error is provided', () => {
    render(
      <AmountField
        placeholder="Amount"
        value="10,00"
        error="Invalid amount"
        onChange={onChangeMock}
        field="amountCents"
      />
    );

    const input = screen.getByLabelText(/Amount/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Invalid amount')).toBeInTheDocument();
  });

  it('calls onChange for valid currency inputs', () => {
    const { rerender } = render(
      <AmountField
        placeholder="Amount"
        value=""
        error=""
        onChange={onChangeMock}
        field="amountCents"
      />
    );

    const input = screen.getByLabelText(/Amount/i);

    fireEvent.change(input, { target: { value: '125,50' } });
    expect(onChangeMock).toHaveBeenCalledWith('amountCents', '125,50');

    fireEvent.change(input, { target: { value: '12345,99' } });
    expect(onChangeMock).toHaveBeenCalledWith('amountCents', '12345,99');

    rerender(
      <AmountField
        placeholder="Amount"
        value="12345,99"
        error=""
        onChange={onChangeMock}
        field="amountCents"
      />
    );

    fireEvent.change(input, { target: { value: '' } });
    expect(onChangeMock).toHaveBeenCalledWith('amountCents', '');
  });

  it('rejects invalid currency inputs', () => {
    render(
      <AmountField
        placeholder="Amount"
        value=""
        error=""
        onChange={onChangeMock}
        field="amountCents"
      />
    );

    const input = screen.getByLabelText(/Amount/i);

    fireEvent.change(input, { target: { value: '0' } });
    fireEvent.change(input, { target: { value: ',' } });
    fireEvent.change(input, { target: { value: '123456' } });
    fireEvent.change(input, { target: { value: '12,345' } });
    fireEvent.change(input, { target: { value: '12.50' } });
    fireEvent.change(input, { target: { value: 'abc' } });

    expect(onChangeMock).not.toHaveBeenCalled();
  });

  it('shows euro adornment on focus and blur', () => {
    render(
      <AmountField
        placeholder="Amount"
        value=""
        error=""
        onChange={onChangeMock}
        field="amountCents"
      />
    );

    const input = screen.getByLabelText(/Amount/i);
    expect(screen.queryByTestId('EuroIcon')).not.toBeInTheDocument();

    fireEvent.focus(input);
    expect(screen.getByTestId('EuroIcon')).toBeInTheDocument();

    fireEvent.blur(input);
    expect(screen.queryByTestId('EuroIcon')).not.toBeInTheDocument();
  });

  it('keeps euro adornment visible when value is non-empty even after blur', () => {
    render(
      <AmountField
        placeholder="Amount"
        value="25,00"
        error=""
        onChange={onChangeMock}
        field="amountCents"
      />
    );

    const input = screen.getByLabelText(/Amount/i);
    expect(screen.getByTestId('EuroIcon')).toBeInTheDocument();

    fireEvent.focus(input);
    fireEvent.blur(input);
    expect(screen.getByTestId('EuroIcon')).toBeInTheDocument();
  });
});