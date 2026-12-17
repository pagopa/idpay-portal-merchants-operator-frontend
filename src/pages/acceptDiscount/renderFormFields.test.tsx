import '@testing-library/jest-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderFormFields } from './renderFormFields';

vi.mock('../../components/Autocomplete/AutocompleteComponent', () => ({
  default: ({ objKey, mpTitle, value, inputError, onChange, onChangeDebounce }: any) => (
    <div>
      <input
        data-testid="autocomplete-field"
        data-obj-key={objKey}
        data-mp-title={mpTitle}
        data-error={String(Boolean(inputError))}
        value={value?.[objKey] ?? ''}
        onChange={(e) => {
          onChangeDebounce?.(e.target.value);
          onChange?.({ [objKey]: e.target.value });
        }}
      />
    </div>
  ),
}));

vi.mock('../../components/AmountField/AmountField', () => ({
  AmountField: ({ placeholder, value, error, field, onChange }: any) => (
    <input
      data-testid="amount-field"
      placeholder={placeholder}
      data-error={error}
      data-field={field}
      value={value ?? ''}
      onChange={(e) => onChange?.(field, e.target.value)}
    />
  ),
}));

describe('renderFormFields', () => {
  const onChangeMock = vi.fn();
  const onChangeDebounceMock = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders autocomplete field and forwards props and callbacks', () => {
    const options = [{ fullProductName: 'Item A' }];
    render(
      renderFormFields.autocomplete({
        key: 'fullProductName',
        field: 'product',
        options,
        error: 'Required',
        value: { fullProductName: 'Item A' },
        onChange: onChangeMock,
        onChangeDebounce: onChangeDebounceMock,
      })
    );

    const input = screen.getByTestId('autocomplete-field');
    expect(input).toHaveValue('Item A');
    expect(input).toHaveAttribute('data-obj-key', 'fullProductName');
    expect(input).toHaveAttribute('data-mp-title', 'name:select-product');
    expect(input).toHaveAttribute('data-error', 'true');

    fireEvent.change(input, { target: { value: 'Item B' } });
    expect(onChangeDebounceMock).toHaveBeenCalledWith('Item B');
    expect(onChangeMock).toHaveBeenCalledWith('product', { fullProductName: 'Item B' });
  });

  it('renders amount field and forwards props and onChange', () => {
    render(
      renderFormFields.amount({
        field: 'amountCents',
        placeholder: 'Amount',
        value: '12,50',
        error: 'Invalid',
        onChange: onChangeMock,
      })
    );

    const input = screen.getByTestId('amount-field');
    expect(input).toHaveValue('12,50');
    expect(input).toHaveAttribute('placeholder', 'Amount');
    expect(input).toHaveAttribute('data-error', 'Invalid');
    expect(input).toHaveAttribute('data-field', 'amountCents');

    fireEvent.change(input, { target: { value: '20,00' } });
    expect(onChangeMock).toHaveBeenCalledWith('amountCents', '20,00');
  });

  it('renders text field and trims value on change', () => {
    render(
      renderFormFields.text({
        field: 'discountCode',
        placeholder: 'Discount code',
        value: 'CODE1',
        error: '',
        onChange: onChangeMock,
      })
    );

    const input = screen.getByLabelText(/Discount code/i);
    expect(input).toHaveValue('CODE1');
    expect(input).toHaveClass('name:discountCode-field');

    fireEvent.change(input, { target: { value: '  NEW_CODE  ' } });
    expect(onChangeMock).toHaveBeenCalledWith('discountCode', 'NEW_CODE');
  });
});