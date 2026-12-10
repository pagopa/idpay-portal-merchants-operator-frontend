import {
  Box,
  Grid,
  Typography,
  Button,
  CircularProgress,
  Backdrop,
  Alert,
} from '@mui/material';
import { theme } from '@pagopa/mui-italia';
import BreadcrumbsBox from '../../components/BreadcrumbsBox/BreadcrumbsBox';
import { TitleBox } from '@pagopa/selfcare-common-frontend/lib';
import { generatePath, useNavigate, useParams } from 'react-router-dom';
import { authPaymentBarCode } from '../../services/merchantService';
import ROUTES from '../../routes';
import { useEffect, useState } from 'react';
import { PAYMENT_ERROR_MESSAGES } from '../../utils/constants';
import AlertComponent from '../../components/Alert/AlertComponent';
import { utilsStore } from '../../store/utilsStore';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import InfoIcon from '@mui/icons-material/Info';
import { useAutoResetBanner } from '../../hooks/useAutoResetBanner';
import { trackAnalytics } from '../../services/analyticsService';
import { useScopedTranslation } from '../../hooks/useScopedTranslation';
import { SummarySectionConfigDef } from '../../utils/types';
import type { PreviewPaymentResponseV2DTO } from '../../api/generated/data-contracts';
import SummaryDiscountCard from './SummaryDiscountCard';

const SummaryAcceptDiscount = () => {
  const { initiativeId } = useParams();
  const [summaryDataObj, setSummaryDataObj] = useState<PreviewPaymentResponseV2DTO | null>(null);
  const [errorAlert, setErrorAlert] = useState(false);
  const [errorAlertMsg, setErrorAlertMsg] = useState('')
  const [authorizeIsLoading, setAuthorizeIsLoading] = useState(false);
  const { t, config } = useScopedTranslation();
  const sections = config<Array<SummarySectionConfigDef>>('pages.summaryAcceptDiscount.sections');
  const expirationAlert = config<boolean>('pages.summaryAcceptDiscount.expirationAlert');
  const expirationDate = new Date(summaryDataObj?.trxEndDate ?? '');
  const durationMinutes = Math.ceil(
    (expirationDate.getTime() - new Date(summaryDataObj?.trxDate ?? '').getTime()) / 60_000
  );
  const navigate = useNavigate();
  const setTransactionAuthorized = utilsStore((state) => state.setTransactionAuthorized);
  useAutoResetBanner([[errorAlert, setErrorAlert]]);

  useEffect(() => {
    const discountCoupon = sessionStorage.getItem('discountCoupon');
    if (discountCoupon) {
      const formData = JSON.parse(discountCoupon);
      setSummaryDataObj(formData);
    }
  }, []);

  const handleAuthorizeDiscount = async () => {
    setAuthorizeIsLoading(true);
    try {
      await authPaymentBarCode(initiativeId, {
        trxCode: summaryDataObj?.trxCode,
        amountCents: summaryDataObj?.originalAmountCents,
        additionalProperties: summaryDataObj?.additionalProperties,
      });
      sessionStorage.removeItem('discountCoupon');
      setAuthorizeIsLoading(false);
      setTransactionAuthorized(true);
      navigate(generatePath(ROUTES.BUY_MANAGEMENT, { initiativeId: initiativeId }));
      trackAnalytics("couponAcceptanceUXConversion")
    } catch (error) {
      const errorCode = error?.response?.data?.code
      setErrorAlert(true);
      setErrorAlertMsg(t(PAYMENT_ERROR_MESSAGES?.[errorCode] ?? 'pages.acceptDiscount.errorAlert'))
      setAuthorizeIsLoading(false);
      trackAnalytics("couponAcceptanceError")
    }
  };

  return (
    <>
      <Box maxWidth="75%" justifySelf="center">
        <Backdrop
          sx={(theme) => ({ color: '#fff', zIndex: theme.zIndex.drawer + 1 })}
          open={authorizeIsLoading}
          onClick={() => setAuthorizeIsLoading(false)}
        >
          <CircularProgress color="inherit" />
        </Backdrop>
        <Box sx={{ margin: '20px' }}>
          <Box mt={2} mb={4}>
            <BreadcrumbsBox
              active={true}
              backLabel={t('commons.exitBtn')}
              items={[
                {
                  label: t('pages.acceptDiscount.title'),
                  path: generatePath(ROUTES.ACCEPT_DISCOUNT, { initiativeId: initiativeId }),
                },
                {
                  label: t('pages.summaryAcceptDiscount.title'),
                  path: generatePath(ROUTES.ACCEPT_DISCOUNT_SUMMARY, { initiativeId: initiativeId }),
                },
              ]}
            />
            <TitleBox
              title={t('pages.summaryAcceptDiscount.title')}
              mtTitle={2}
              variantTitle="h4"
              subTitle={t('pages.summaryAcceptDiscount.subtitle')}
              variantSubTitle="body2"
            />
          </Box>
          {expirationAlert && durationMinutes > 0 && (
            <Alert
              icon={<InfoIcon />}
              severity="info"
              variant="outlined"
              sx={{
                backgroundColor: theme.palette.info[100],
                '& .MuiAlert-icon': { color: theme.palette.info[850] },
              }}
            >
              {t('pages.summaryAcceptDiscount.expirationAlert', {
                duration: durationMinutes.toLocaleString('it-IT', {
                  style: 'unit', unit: 'minute', unitDisplay: 'long',
                }),
                hour: expirationDate.toLocaleTimeString('it-IT', {
                  hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome',
                }),
                date: expirationDate.toLocaleDateString('it-IT', {
                  day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Rome',
                }),
              })}
            </Alert>
          )}
          {!expirationAlert && summaryDataObj?.extendedAuthorization === true && (
            <Alert
              icon={<WarningAmberIcon />}
              severity="warning"
              sx={{
                backgroundColor: 'white',
                '& .MuiAlert-icon': {
                  color: '#FFCB46',
                },
              }}
            >
              <Typography
                variant="body2"
                sx={{
                  fontWeight: theme.typography.fontWeightRegular,
                  color: theme.palette.text.secondary,
                }}
              >
                {t('pages.summaryAcceptDiscount.alert')}
              </Typography>
            </Alert>
          )}
          <Grid container spacing={2} sx={{ maxWidth: '920px' }} mt={2}>
            {sections.map((section) => (
              <Grid key={section.id} size={12}>
                <SummaryDiscountCard section={section} data={summaryDataObj} />
              </Grid>
            ))}
          </Grid>
          <Box display={'flex'} justifyContent={'space-between'} gap={2} mt={4}>
            <Button variant="outlined" onClick={() => navigate(generatePath(ROUTES.ACCEPT_DISCOUNT, { initiativeId: initiativeId }))}>
              {t('commons.backBtn')}
            </Button>
            <Button variant="contained" onClick={handleAuthorizeDiscount}>
              {t('pages.acceptDiscount.title')}
            </Button>
          </Box>
        </Box>
      </Box>
      <AlertComponent
        isOpen={errorAlert}
        contentStyle={{ right: '20px' }}
        error
        message={errorAlertMsg}
      />
    </>
  );
};

export default SummaryAcceptDiscount;
