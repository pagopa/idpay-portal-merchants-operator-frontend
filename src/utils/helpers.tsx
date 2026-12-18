import { Chip, Tooltip, Typography } from '@mui/material';
import { MISSING_DATA_PLACEHOLDER } from './constants';
import { GridRenderCellParams } from '@mui/x-data-grid';
import { theme } from '@pagopa/mui-italia';
import { FormatDateProps } from './types';

export const renderText = ({text, tooltip, bold}: {text: string, tooltip?: boolean, bold?: boolean}) => {
  const sx = {
    ...(tooltip ? {
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    } : {
      wordWrap: "break-word",
      maxWidth: "100%"
    }),
    ...(bold || !text ? { fontWeight: theme.typography.fontWeightMedium } : {}),
  }
  return <Tooltip title={tooltip && (text || MISSING_DATA_PLACEHOLDER)}>
    <Typography
      sx={sx}
    >
      {text || MISSING_DATA_PLACEHOLDER}
    </Typography>
  </Tooltip>
}

export function getStatusChip(t: any, status: string) {
  const statusMap: Record<string, { label: string; backgroundColor: string; color: string; border?: string }> = {
    AUTHORIZED: {
      label: t('commons.statusEnum.transaction.authorized'),
      backgroundColor: '#EEEEEE !important',
      color: '#17324D !important',
    },
    REFUNDED: {
      label: t('commons.statusEnum.transaction.refunded'),
      backgroundColor: '#C4DCF5 !important',
      color: '#17324D !important',
    },
    CANCELLED: {
      label: t('commons.statusEnum.transaction.cancelled'),
      backgroundColor: '#FFE0E0 !important',
      color: '#761F1F !important',
    },
    CAPTURED: {
      label: t('commons.statusEnum.transaction.captured'),
      backgroundColor: '#FFF5DA !important',
      color: '#614C16 !important',
    },
    REWARDED: {
      label: t('commons.statusEnum.transaction.rewarded'),
      backgroundColor: '#E1F4E1 !important',
      color: '#224021 !important',
    },
    INVOICED: {
      label: t('commons.statusEnum.transaction.invoiced'),
      backgroundColor: '#E1F5FE !important',
      color: '#215C76 !important',
    },
    REVOKED: {
      label: t('commons.statusEnum.transaction.revoked'),
      backgroundColor: '#FFFFFF !important',
      color: '#17324D !important',
      border: '1px solid rgba(0, 0, 0, 0.23)',
    },
  };

  const config = statusMap[status] ?? {
    label: 'Errore',
    backgroundColor: '#E1F4E1 !important',
    color: '#17324D !important',
  };

  return (
    <Chip
      label={config.label}
      size="small"
      sx={{
        backgroundColor: config.backgroundColor,
        color: config.color,
        ...(config.border && { border: config.border }),
      }}
    />
  );
}

export function formatEuro(value: number) {
  return (
    !isNaN(value) && (value / 100).toLocaleString('it-IT', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + '€'
  );
}

export const formatDate = (
  value: string | number | Date,
  props: FormatDateProps = {
    locale: 'it-IT',
    options: {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }
  }
) => {
  if (!value) return;
  const formattedDate = new Date(value)
    .toLocaleDateString(props.locale, props.options)
    .replace(',', '');
  return formattedDate;
};

export function filterInputWithSpaceRule(value: string): string {
  const alnumCount = (value.match(/[a-zA-Z0-9]/g) || []).length;
  if (alnumCount < 5) {
    return value.replace(/\s/g, '');
  }
  return Array.from(value).reduce(
    (acc, char) => {
      if (char === ' ') {
        if (acc.result.length === 0) {
          return { ...acc, prevSpace: true };
        }
        if (acc.prevSpace) {
          return acc;
        }
        return {
          result: acc.result + ' ',
          prevSpace: true,
        };
      } else {
        return {
          result: acc.result + char,
          prevSpace: false,
        };
      }
    },
    { result: '', prevSpace: false }
  ).result;
}

export function downloadFileFromBase64(base64: string, fileName: string) {
  const base64Data = base64.replace(/^data:application\/pdf;base64,/, '');

  const binaryString = atob(base64Data);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const blob = new Blob([bytes], { type: 'application/pdf' });

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a?.classList?.add('name:download-file');
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const handleCodeChange = (event, formik, length, codeName) => {
  const { value } = event.target;
  const alphanumericRegex = /^[a-zA-Z0-9]*$/;

  if (!(value.includes(' ') || value.length > length)) {
    if (!alphanumericRegex.test(value)) {
      return `Il codice ${codeName} deve contenere al massimo ${length} caratteri alfanumerici.`;
    }

    formik.handleChange(event);
    return '';
  }
};

export const renderCellWithTooltip = (value: unknown) => {
  const renderableValue =
    value === null || value === undefined
      ? ''
      : typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
        ? String(value)
        : value instanceof Date
          ? value.toISOString()
          : typeof value === 'object'
            ? JSON.stringify(value)
            : String(value);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        height: '100%',
        width: '100%',
      }}
    >
      <Tooltip title={renderableValue}>
        <Typography
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {renderableValue}
        </Typography>
      </Tooltip>
    </div>
  );
};

export const renderMissingDataWithTooltip = () => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        width: '100%',
      }}
    >
      <Tooltip title={MISSING_DATA_PLACEHOLDER}>
        <Typography
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {MISSING_DATA_PLACEHOLDER}
        </Typography>
      </Tooltip>
    </div>
  );
};

export const checkTooltipValue = (params, key?: string) => {
  if (key) {
    const v = params?.value?.[key];
    if (v === null || v === undefined || v === '') {
      return renderMissingDataWithTooltip();
    }
    return renderCellWithTooltip(v);
  }

  if (params?.value === null || params?.value === undefined || params?.value === '') {
    return renderMissingDataWithTooltip();
  }

  return renderCellWithTooltip(params.value);
};

export const checkEuroTooltip = (params: GridRenderCellParams) => {
  if (params?.value || params?.value === 0) {
    return renderCellWithTooltip(formatEuro(params.value as number));
  }
  return renderMissingDataWithTooltip();
};

export const checkDateTooltip = (
  params: GridRenderCellParams,
  props?: FormatDateProps) => {
  if (!params?.value) {
    return renderMissingDataWithTooltip();
  }
  const formattedDate = formatDate(params.value, props);
  return renderCellWithTooltip(formattedDate);
};

export const replaceValues = (string: string, values: Record<string, string>) => {
  return Object.entries(values).reduce((acc, [key, value]) => acc.replace(key, value), string)
}

export function buildNamespaceKey(name: string, startDate: string): string {
  if (!name || !startDate) {
    return '';
  }

  const year = new Date(startDate).getFullYear();

  const words = name.toLowerCase().match(/[a-z0-9]+/g);

  if (!words) {
    return '';
  }

  const camelCaseName = words
    .map((word, index) => (index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join('');

  return `${camelCaseName}${year}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const normalizeObj = (obj: Record<string, any>, parentKey?: string) => {
  const isObj = Object.prototype.toString.call(obj) === "[object Object]" &&
    Object.getPrototypeOf(obj) === Object.prototype;

  return isObj ? Object.entries(obj).reduce((acc, [key, value]) => {
    const objKey = parentKey ? `${parentKey}.${key}` : key
    return { ...acc, ...normalizeObj(value, objKey) }
  }, {}) : parentKey ? { [parentKey]: obj } : obj
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const plainObj = (obj: Record<string, any>) => {
  const isObj = (item) => Object.prototype.toString.call(item) === "[object Object]" &&
    Object.getPrototypeOf(item) === Object.prototype;

  return isObj(obj) ? Object.entries(obj).reduce((acc, [key, value]) => {
    return { ...acc, ...(isObj(value) ? plainObj(value) : { [key]: value }) }
  }, {}) : obj
}

export const pathCleaner = (path: string, whiteList: Array<string>) => {
  return path.split('/').filter(path => whiteList.includes(path)).join('/')
}

export const keysRemover = (obj: Record<string, any>, keys: Array<string>) => {
  return Object.fromEntries(
    Object.entries(obj).filter(([key]) => !keys.includes(key))
  )
}

export const extractNameMP = (classes: Array<string>) => {
  return classes?.find((elClass) => elClass?.match(/^name:/))?.replace('name:', '')
}

export const trimFilename = (filename: string, length: number = 10) => {
  const regex = /^(.+)(\.[^.]+)$/;
  const match = filename.match(regex);
  const [, name, extension] = match;
  return name.length > length ? `${name.substring(0, length)}${extension}` : filename
}