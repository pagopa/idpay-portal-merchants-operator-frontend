import { Box, Chip, Grid, Stack, Typography } from '@mui/material';
import VerifiedIcon from '@mui/icons-material/Verified';
import { theme } from '@pagopa/mui-italia';
import { useScopedTranslation } from '../../hooks/useScopedTranslation';
import { MISSING_DATA_PLACEHOLDER } from '../../utils/constants';
import { SummaryFieldConfigDef, SummarySectionConfigDef } from '../../utils/types';
import type { PreviewPaymentResponseV2DTO } from '../../api/generated/data-contracts';

type Props = {
  section: SummarySectionConfigDef;
  data: PreviewPaymentResponseV2DTO | null;
};

const formatValue = (value: unknown, type: SummaryFieldConfigDef['type'], hasData: boolean) => {
  if (type === 'date') {
    return hasData
      ? new Date(value as string).toLocaleDateString('it-IT')
      : MISSING_DATA_PLACEHOLDER;
  }
  if (type === 'euro') {
    return value || value === 0
      ? (Number(value) / 100).toLocaleString('it-IT', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }) + ' €'
      : MISSING_DATA_PLACEHOLDER;
  }
  return value ?? MISSING_DATA_PLACEHOLDER;
};

const SummaryDiscountCard = ({ section, data }: Props) => {
  const { t } = useScopedTranslation();
  const isVerified = data?.extendedAuthorization === false;

  return (
    <Box
      sx={{ backgroundColor: theme.palette.background.paper, borderRadius: '4px' }}
      py={3}
      px={3}
    >
      <Grid container spacing={2}>
        <Grid size={12} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography
            variant="body1"
            fontWeight={theme.typography.fontWeightBold}
            sx={{ textTransform: 'uppercase' }}
          >
            {t(section.title)}
          </Typography>
          {section.verified && isVerified && (
            <Chip
              label={t('pages.summaryAcceptDiscount.verifiedIdentity')}
              size="small"
              icon={<VerifiedIcon sx={{ color: '#0073E6 !important' }} />}
            />
          )}
        </Grid>
        {section.fields.map(({ field, source, label, type, valueKey, uppercase, verified }) => {
          const value = source ? data?.[source]?.[field] : data?.[field];
          const formattedValue = valueKey
            ? t(valueKey)
            : verified
              ? value
              : formatValue(value, type, !!data);
          const fieldValue = (
            <Typography
              variant={verified ? 'body1' : 'body2'}
              sx={{
                fontWeight: theme.typography.fontWeightMedium,
                textTransform: uppercase ? 'uppercase' : undefined,
              }}
            >
              {formattedValue}
            </Typography>
          );

          return (
            <Grid key={field} size={12}>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: theme.typography.fontWeightRegular,
                  color: theme.palette.text.secondary,
                }}
              >
                {t(label)}
              </Typography>
              {type === 'chip' ? (
                <Chip label={formattedValue} sx={{ marginTop: '10px' }} />
              ) : verified ? (
                <Stack direction="row" spacing={1}>
                  {fieldValue}
                  {isVerified && (
                    <VerifiedIcon sx={{ color: '#0073E6 !important' }} fontSize="small" />
                  )}
                </Stack>
              ) : (
                fieldValue
              )}
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
};

export default SummaryDiscountCard;
