import { TextField } from "@mui/material"
import AutocompleteComponent from "../../components/Autocomplete/AutocompleteComponent"
import { AmountField } from "../../components/AmountField/AmountField";
import { FormFieldsConfigDef } from "../../utils/types";

type Props<T> = FormFieldsConfigDef & {
    options?: Array<T>;
    error?: string;
    value?: T;
    onChange?: (field: string, value: T) => void;
    onChangeDebounce?: (value: string) => Promise<void>
}

export const renderFormFields = {
    autocomplete: ({ key, options, field, error, value, onChange, onChangeDebounce }: Props<Record<string, string>>) =>
        <AutocompleteComponent
            objKey={key || ''}
            mpTitle={`name:select-${field}`}
            required
            options={options}
            onChangeDebounce={(value) => onChangeDebounce(value)}
            onChange={(value) => onChange(field, value)}
            inputError={!!error}
            value={value}
            width="86%"
        />,
    amount: ({ placeholder, value, error, onChange, field }: Props<string>) => {
        const props = { placeholder, value, error, onChange, field }
        return <AmountField {...props} />
    },
    text: ({ placeholder, value, error, onChange, field }: Props<string>) =>
        <TextField
            required
            variant="outlined"
            label={placeholder}
            size="small"
            value={value}
            sx={{
                mt: 2,
                '& .MuiFormLabel-root.Mui-error': {
                    color: '#5C6E82 !important',
                },
            }}
            error={!!error}
            helperText={error}
            onChange={(e) => onChange(field, e.target.value.trim())}
            slotProps={{
                htmlInput: {
                    className: `name:${field}-field`
                }
            }}
        />
}