import { useTranslation } from 'react-i18next';
import { trackAnalytics } from '../../services/analyticsService';
import { invoiceTransactionApi } from '../../services/merchantService';
import FileUploadAction from '../../components/FileUploadAction/FileUploadAction';
import styles from '../reverse/reverse.module.css';
import ROUTES from '../../routes.ts';
import { generatePath, useParams } from 'react-router-dom';

const Refund = () => {
  const { t } = useTranslation();
  const {initiativeId} = useParams()

  return (
    <FileUploadAction
      titleKey="pages.refund.title"
      subtitleKey=""
      i18nBlockKey="pages.refund"
      apiCall={async (...args) => {
        await invoiceTransactionApi(...args);
        trackAnalytics('loadInvoiceUXSuccess');
      }}
      successStateKey="refund"
      breadcrumbsLabelKey={t('routes.refund')}
      breadcrumbsProp={{
        label: t('routes.purchaseManagement'),
        path: generatePath(ROUTES.BUY_MANAGEMENT, {initiativeId: initiativeId}),
      }}
      manualLink={import.meta.env.VITE_MANUAL_LINK}
      styleClass={styles.uploadFileContainer}
      docNumberTitle={t('pages.refund.invoiceTitle')}
      docNumberInsert={t('pages.refund.insertInvoice')}
      docNumberLabel={t('pages.refund.invoiceLabel')}
    />
  );
};

export default Refund;
