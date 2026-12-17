import {
  Box,
  Button,
  Grid,
  Backdrop,
  CircularProgress,
  Typography,
} from '@mui/material';
import BreadcrumbsBox from '../../components/BreadcrumbsBox/BreadcrumbsBox';
import { TitleBox } from '@pagopa/selfcare-common-frontend/lib';
import AcceptDiscountCard from './AcceptDiscountCard';
import { useState, useEffect, useMemo } from 'react';
import ModalComponent from '../../components/Modal/ModalComponent';
import { PAYMENT_ERROR_MESSAGES } from '../../utils/constants';
import { getInitiativeProductsList, previewPayment } from '../../services/merchantService';
import AlertComponent from '../../components/Alert/AlertComponent';
import { generatePath, useNavigate, useParams } from 'react-router-dom';
import ROUTES from '../../routes';
import { trackAnalytics } from '../../services/analyticsService';
import { useScopedTranslation } from '../../hooks/useScopedTranslation';
import { FormFieldsConfigDef, PreviewPaymentParams } from '../../utils/types';
import { renderFormFields } from './renderFormFields';

const AcceptDiscount = () => {
  const { t, config } = useScopedTranslation();
  const { initiativeId } = useParams();
  const [modalIsOpen, setModalIsOpen] = useState(false);
  const [options, setOptions] = useState([])
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({});
  const [errorAlert, setErrorAlert] = useState(false);
  const [errorAlertMessage, setErrorAlertMessage] = useState('pages.acceptDiscount.errorAlert');
  const [previewIsLoading, setPreviewIsLoading] = useState(false);
  const fields = useMemo(() => config<Array<FormFieldsConfigDef>>('pages.acceptDiscount.formFields'), [config])

  const navigate = useNavigate();

  const fetchProductsList = async (fullProductName?: string) => {
    try {
      const { content } = await getInitiativeProductsList(initiativeId, { fullProductName, size: 50 });
      setOptions(content);
    } catch {
      setOptions([]);
    }
  };

  const onFormDataChange = <T,>(field: string, value: T) => setFormData((prev) => ({ ...prev, [field]: value }))

  const onExit = () => {
    sessionStorage.removeItem('discountCoupon');
    navigate(generatePath(ROUTES.BUY_MANAGEMENT, { initiativeId: initiativeId }));
  };

  const onConfirm = async () => {
    const errors = fields.reduce((acc, { field }) =>
      ({ ...acc, ...(!formData?.[field] && { [field]: t('validation.requiredField') }) }), {})

    const isValid = !Object.keys(errors).length

    setFieldErrors(errors as Record<string, string>)
    if (!isValid) {
      trackAnalytics("couponInvalidCodeError", { reason: `Empty fields: ${Object.keys(errors)}` })
      return
    }
    setPreviewIsLoading(true);
    try {
      const data = fields.reduce((acc, { field, apiFields }) => {
        return {
          ...acc, ...apiFields.reduce((acc, apiField) => {
            return { ...acc, [apiField]: formData?.[field]?.[apiField] || formData?.[field] }
          }, {})
        }
      }, {})

      const response = await previewPayment(initiativeId, data as PreviewPaymentParams);

      sessionStorage.setItem(
        'discountCoupon',
        JSON.stringify({ ...response, ...formData })
      );

      navigate(generatePath(ROUTES.ACCEPT_DISCOUNT_SUMMARY, { initiativeId: initiativeId }));

    } catch (error) {
      const errorCode: string = error?.response?.data?.code;

      if (PAYMENT_ERROR_MESSAGES?.[errorCode]) {
        setFieldErrors((prev) => ({ ...prev, discountCode: t(PAYMENT_ERROR_MESSAGES?.[errorCode]) }));
        setPreviewIsLoading(false);
      } else {
        setErrorAlertMessage('pages.acceptDiscount.errorAlert');
        setErrorAlert(true);
      }
      trackAnalytics("couponInvalidCodeError", { reason: errorCode })
    } finally {
      setPreviewIsLoading(false);
    }
  }

  useEffect(() => {
    if (errorAlert) {
      const timer = setTimeout(() => {
        setErrorAlert(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [errorAlert]);


  useEffect(() => {
    if (sessionStorage.getItem('discountCoupon')) {
      const discountCoupon = JSON.parse(sessionStorage.getItem('discountCoupon'));
      const formattedCoupon = {
        ...discountCoupon,
        amountCents: (discountCoupon.originalAmountCents / 100).toFixed(2).replace('.', ','),
        discountCode: discountCoupon.trxCode,
      }
      setFormData(fields.reduce((acc, { field }) => ({ ...acc, [field]: formattedCoupon?.[field] }), {}));
    }
  }, []);

  return (
    <>
      <Box maxWidth="75%" justifySelf="center">
        <Backdrop
          sx={(theme) => ({ color: '#fff', zIndex: theme.zIndex.drawer + 1 })}
          open={previewIsLoading}
          onClick={() => setPreviewIsLoading(false)}
        >
          <CircularProgress color="inherit" />
        </Backdrop>
        <Box sx={{ margin: '20px' }}>
          <Box mt={2} mb={4}>
            <BreadcrumbsBox
              backLabel={t('commons.exitBtn')}
              items={[]}
              active={true}
              onClickBackButton={() => setModalIsOpen(true)}
            />
            <TitleBox
              title={t('pages.acceptDiscount.title')}
              mtTitle={2}
              variantTitle="h4"
              subTitle={t('pages.acceptDiscount.subtitle')}
              variantSubTitle="body2"
            />
          </Box>
          <Grid container spacing={2} mb={3}>
            {!!fields?.length && fields?.map(({ key, field, type, required, title, description, label, placeholder, apiFields }) => {
              const formFieldProps = {
                key,
                options,
                field,
                required,
                value: formData?.[field],
                error: fieldErrors?.[field],
                onChange: onFormDataChange,
                onChangeDebounce: fetchProductsList,
                apiFields,
                placeholder: t(placeholder)
              }
              return <Grid key={field} size={{ xs: 12, md: 12, lg: 12 }}>
                <AcceptDiscountCard
                  titleBox={t(title)}
                  subTitleBox={t(description)}
                  inputTitle={t(label)}
                >
                  {renderFormFields?.[type](formFieldProps)}
                </AcceptDiscountCard>
              </Grid>
            })}
          </Grid>
          <Box display={'flex'} justifyContent={'space-between'} gap={2} mt={4}>
            <Button variant="outlined" onClick={() => setModalIsOpen(true)}>
              {t('commons.backBtn')}
            </Button>
            <Button variant="contained" onClick={onConfirm}>
              {t('commons.continueBtn')}
            </Button>
          </Box>
          <ModalComponent open={modalIsOpen} onClose={() => setModalIsOpen(false)}>
            <Box display={'flex'} flexDirection={'column'} gap={2}>
              <Typography variant="h6">{t('pages.acceptDiscount.modalTitle')}</Typography>
              <Typography variant="body1">{t('pages.acceptDiscount.modalDescription')}</Typography>
            </Box>
            <Box display={'flex'} justifyContent={'flex-end'} gap={2} mt={1}>
              <Button variant="outlined" onClick={() => setModalIsOpen(false)}>
                {t('commons.cancelBtn')}
              </Button>
              <Button variant="contained" onClick={onExit}>
                {t('commons.exitBtn')}
              </Button>
            </Box>
          </ModalComponent>
        </Box>
      </Box>
      <AlertComponent
        isOpen={errorAlert}
        contentStyle={{ right: '20px' }}
        error
        message={t(errorAlertMessage)}
      />
    </>
  );
};

export default AcceptDiscount;
