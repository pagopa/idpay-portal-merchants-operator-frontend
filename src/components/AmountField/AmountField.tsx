import { InputAdornment, TextField } from "@mui/material";
import EuroIcon from "@mui/icons-material/Euro";
import { useState } from "react";

type Props = {
    placeholder: string
    value: string
    error: string
    onChange: (field: string, value: string) => void
    field: string
}

export const AmountField = ({ placeholder, value, error, onChange, field }: Props) => {
    const [isFocused, setIsFocused] = useState(false);
    const regex = /^(?!0$)(?!,$)\d{0,5}(?:,\d{0,2})?$/;
    return <TextField
        required
        variant="outlined"
        label={placeholder}
        size="small"
        value={value ?? ''}
        sx={{
            '& .MuiFormLabel-root.Mui-error': {
                color: '#5C6E82 !important',
            },
        }}
        error={!!error}
        helperText={error || ''}
        onChange={(e) => regex.test(e.target.value) && onChange(field, e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        slotProps={{
            htmlInput: {
                className: `name:${field}-field`
            },
            input: {
                startAdornment:
                    isFocused || value ? (
                        <InputAdornment position="start">
                            <EuroIcon fontSize="small" />
                        </InputAdornment>
                    ) : null,
            },
            inputLabel: {
                shrink: Boolean(isFocused || value),
            },
        }}
    />
}