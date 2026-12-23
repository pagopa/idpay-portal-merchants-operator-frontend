import { useTranslation } from 'react-i18next';
import {
  reverseTransactionApi,
  reverseInvoicedTransactionApi,
} from '../../services/merchantService';
import FileUploadAction from '../../components/FileUploadAction/FileUploadAction';
import styles from './reverse.module.css';
import ROUTES from '../../routes.ts';
import { generatePath, Navigate, useLocation, useParams } from 'react-router-dom';

const Reverse = () => {
  const { initiativeId } = useParams()
  const { t } = useTranslation();
  const { state } = useLocation();
  const status = state?.status;
  const path = generatePath(ROUTES.BUY_MANAGEMENT, { initiativeId });

  if (status !== 'CAPTURED' && status !== 'INVOICED') {
    return <Navigate to={path} replace />;
  }

  return (
    <FileUploadAction
      titleKey="pages.reverse.title"
      subtitleKey="pages.reverse.subtitle"
      i18nBlockKey="pages.reverse"
      apiCall={status === 'INVOICED' ? reverseInvoicedTransactionApi : reverseTransactionApi}
      successStateKey="reverse"
      breadcrumbsLabelKey={t('routes.reverse')}
      breadcrumbsProp={{ label: t('routes.purchaseManagement'), path }}
      manualLink={import.meta.env.VITE_MANUAL_LINK}
      styleClass={styles.uploadFileContainer}
      docNumberTitle={t('pages.reverse.creditNoteTitle')}
      docNumberInsert={t('pages.reverse.insertCreditNote')}
      docNumberLabel={t('pages.reverse.creditNoteLabel')}
    />
  );
};

export default Reverse;
