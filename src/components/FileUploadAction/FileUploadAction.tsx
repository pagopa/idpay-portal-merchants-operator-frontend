import { Box, Typography, Link, Stack, Button, Alert, TextField } from '@mui/material';
import BreadcrumbsBox from '../BreadcrumbsBox/BreadcrumbsBox';
import { useTranslation } from 'react-i18next';
import { TitleBox } from '@pagopa/selfcare-common-frontend/lib';
import { generatePath, useNavigate, useParams } from 'react-router-dom';
import ROUTES from '../../routes';
import { SingleFileInput, theme } from '@pagopa/mui-italia';
import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import FileUploadIcon from '@mui/icons-material/FileUpload';
import AlertComponent from '../Alert/AlertComponent';
import { REQUIRED_FIELD_ERROR } from '../../utils/constants.ts';
import { trimFilename } from '../../utils/helpers.tsx';
import { utilsStore } from '../../store/utilsStore.ts';

interface BreadcrumbsProps {
  label: string;
  path: string;
}

interface FileUploadActionProps {
  titleKey: string;
  subtitleKey: string;
  i18nBlockKey: string;
  apiCall: (initiativeId: string, trxId: string, file: File, docNumber: string) => Promise<unknown>;
  successStateKey: string;
  breadcrumbsLabelKey: string;
  breadcrumbsProp: BreadcrumbsProps;
  manualLink: string;
  styleClass: string;
  docNumberTitle: string;
  docNumberInsert: string;
  docNumberLabel: string;
}

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;
const VALID_MIME_TYPES = ['application/pdf', 'application/xml', 'text/xml'];
const FILE_NAME_MAX_LENGTH = 40;

const FileUploadAction: React.FC<FileUploadActionProps> = ({
  titleKey,
  subtitleKey,
  i18nBlockKey,
  apiCall,
  successStateKey,
  breadcrumbsLabelKey,
  breadcrumbsProp,
  manualLink,
  docNumberTitle,
  docNumberInsert,
  docNumberLabel,
  styleClass,
}) => {
  const { trxId, fileDocNumber, initiativeId } = useParams<{
    trxId: string;
    fileDocNumber: string;
    initiativeId: string
  }>();
  const [file, setFile] = useState<File | null>(null);
  const [requiredFileError, setRequiredFileError] = useState<boolean>(false);
  const [docNumber, setDocNumber] = useState<string>('');
  const [docNumberError, setDocNumberError] = useState<boolean>(false);
  const [fileSizeError, setFileSizeError] = useState<boolean>(false);
  const [fileTypeError, setFileTypeError] = useState<boolean>(false);
  const [loadingFile, setLoadingFile] = useState<boolean>(false);
  const [errorAlert, setErrorAlert] = useState({ isOpen: false, message: '' });
  const { t } = useTranslation();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const observerRef = useRef(null);
  const setReverseUpload = utilsStore((state) => state.setReverseUpload);
  const setRefundUpload = utilsStore((state) => state.setRefundUpload);

  const successMap = useMemo(() => ({
    refund: () => setRefundUpload(true),
    reverse: () => setReverseUpload(true)
  }), [setRefundUpload, setReverseUpload])

  const errorMessageMap = {
    PAYMENT_STATUS_NOT_VALID: `${i18nBlockKey}.deniedSentError`,
    PAYMENT_REWARD_BATCH_ELIGIBILITY_NOT_ALLOWED: `${i18nBlockKey}.alreadySentError`,
    PAYMENT_INVOICE_NOT_FOUND: `${i18nBlockKey}.documentNotFound`
  }

  const setupUpload = useCallback((node) => {
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }
    if (!node) return
    const applyAttributes = () => {
      const uploadBtn = node.querySelector('.MuiBox-root button')
      const removeFileBtn = node.querySelector('.MuiIconButton-root')
      const uploadInput = node.querySelector('input')
      if (uploadBtn) uploadBtn.setAttribute('aria-label', t(`${i18nBlockKey}.uploadFile`))
      if (removeFileBtn) removeFileBtn.setAttribute('aria-label', 'Rimuovi file')
      if (uploadInput) uploadInput.classList.add('name:select-file')
    }
    applyAttributes();
    const observer = new MutationObserver(() => {
      applyAttributes();
    });
    observer.observe(node, {
      childList: true,
      subtree: true
    });
  }, [i18nBlockKey, t])

  useEffect(() => {
    if (errorAlert) {
      const timer = setTimeout(() => {
        setErrorAlert({ ...errorAlert, isOpen: false });
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [errorAlert]);

  useEffect(() => {
    if (fileDocNumber) {
      const decripted = atob(fileDocNumber)
      setDocNumber(decripted !== 'undefined' ? decripted : '')
    }
  }, [fileDocNumber])

  const handleFileSelect = (selectedFile: File) => {
    if (selectedFile) {
      setRequiredFileError(false);
    }
    if (!VALID_MIME_TYPES.includes(selectedFile.type)) {
      setFileTypeError(true);
      setFile(null);
      return;
    }
    if (selectedFile.size <= MAX_FILE_SIZE_BYTES) {
      setFile(selectedFile);
      setFileSizeError(false);
      setFileTypeError(false);
    } else {
      setFileSizeError(true);
      setFileTypeError(false);
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleAction = async () => {
    if (!file) {
      setRequiredFileError(true);
      setFileSizeError(false);
      setFileTypeError(false);
    }
    if (!docNumber || docNumber === '' || docNumber.trim().length < 2) {
      setDocNumberError(true);
    }
    if (file && trxId && docNumber.trim() && docNumber.trim().length >= 2) {
      setLoadingFile(true);
      try {
        await apiCall(initiativeId, trxId, file, docNumber);
        setLoadingFile(false);
        if (successMap?.[successStateKey]) {
          successMap[successStateKey]()
        }
        navigate(breadcrumbsProp?.path);
      } catch (error) {
        const errorResponseCode = error?.response?.data?.code;
        setErrorAlert({ isOpen: true, message: t(errorMessageMap?.[errorResponseCode] ?? `${i18nBlockKey}.errorAlert`) });
        setLoadingFile(false);
      }
    }
  };

  const handleBackNavigation = () => {
    navigate(breadcrumbsProp?.path);
  };

  const handleDocNumberChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.value.length <= 100) {
      setDocNumber(event.target.value);
    }
  };

  return (
    <>
      <Box p={4} maxWidth="75%" justifySelf="center">
        <BreadcrumbsBox
          backLabel={t('commons.exitBtn')}
          items={[
            { label: breadcrumbsProp?.label, path: breadcrumbsProp?.path },
            { label: breadcrumbsLabelKey, path: generatePath(ROUTES.REVERSE, { initiativeId: initiativeId, trxId: trxId }) },
          ]}
          active={true}
          onClickBackButton={() => navigate(breadcrumbsProp?.path)}
        />
        <TitleBox
          title={t(titleKey)}
          mtTitle={3}
          variantTitle="h4"
          subTitle={t(subtitleKey)}
          variantSubTitle="body2"
        />
        <Box
          mt={3}
          py={3}
          px={4}
          sx={{ backgroundColor: theme.palette.background.paper }}
          borderRadius={'4px'}
        >
          <Box mb={3}>
            <Typography mt={2} variant="h6" fontWeight={theme.typography.fontWeightBold}>
              {docNumberTitle}
            </Typography>
          </Box>
          <Box mt={2}>
            <Typography variant="body2" fontWeight={theme.typography.fontWeightMedium}>
              {docNumberInsert}
            </Typography>
          </Box>
          <TextField
            variant="outlined"
            fullWidth
            value={docNumber}
            onChange={handleDocNumberChange}
            onBlur={() => {
              // eslint-disable-next-line @typescript-eslint/no-unused-expressions
              !docNumber || docNumber === '' || docNumber.trim().length < 2
                ? setDocNumberError(true)
                : setDocNumberError(false);
            }}
            label={docNumberLabel}
            required
            size="small"
            sx={{
              mt: 2,
              '& .MuiFormLabel-root.Mui-error': {
                color: '#5C6E82 !important',
              },
            }}
            error={docNumberError}
            helperText={
              docNumberError && docNumber === ''
                ? REQUIRED_FIELD_ERROR
                : docNumberError && docNumber?.trim().length < 2
                  ? 'Lunghezza minima 2 caratteri'
                  : ''
            }
            slotProps={{
              htmlInput: { className: 'name:document-number-input' }
            }}
          />
        </Box>

        <Box
          sx={{
            backgroundColor: theme.palette.background.paper,
            borderRadius: '4px',
            minWidth: { lg: '1000px' },
          }}
          mt={4}
          p={3}
          className={styleClass}
        >
          <Typography variant="h6" fontWeight={theme.typography.fontWeightBold}>
            {t(`${i18nBlockKey}.creditNote`)}
          </Typography>
          <Typography variant="body2" mt={4} mb={1} sx={{ marginTop: '32px !important' }}>
            {t(`${i18nBlockKey}.creditNoteSubtitle`)}
          </Typography>
          <Link
            onClick={() => window.open(manualLink || '', '_blank')}
            sx={{
              cursor: 'pointer',
              fontWeight: theme.typography.fontWeightMedium,
              fontSize: '14px',
            }}
          >
            {t(`${i18nBlockKey}.manualLink`)}
          </Link>
          {fileSizeError && (
            <Box mt={2}>
              <Alert data-testid="alert" severity="error">
                {t(`commons.fileSizeError`)}
              </Alert>
            </Box>
          )}
          {fileTypeError && (
            <Box data-testid="alert" mt={2}>
              <Alert severity="error">{t(`${i18nBlockKey}.fileNotSupported`)}</Alert>
            </Box>
          )}
          {requiredFileError && (
            <Box data-testid="alert" mt={2}>
              <Alert severity="error">{t('errors.requiredFileError')}</Alert>
            </Box>
          )}
          <Box ref={setupUpload} mt={1} mb={2}>
            <SingleFileInput
              onFileSelected={handleFileSelect}
              onFileRemoved={handleRemoveFile}
              value={file && new File([file], trimFilename(file.name, FILE_NAME_MAX_LENGTH))}
              dropzoneLabel={t(`${i18nBlockKey}.uploadFile`)}
              dropzoneButton={t(`${i18nBlockKey}.uploadFileButton`)}
              rejectedLabel={t(`${i18nBlockKey}.fileNotSupported`)}
              loading={loadingFile}
            />
          </Box>
          <Box>
            <input
              type="file"
              accept="application/pdf, application/xml"
              ref={fileInputRef}
              style={{ display: 'none' }}
              data-testid="upload-input-test"
              onChange={(e) => {
                const selectedFile = e.target.files?.[0];
                if (selectedFile) {
                  handleFileSelect(selectedFile);
                }
                e.target.value = '';
              }}
            />

            {file && (
              <Button
                aria-label={t(`${i18nBlockKey}.replaceFile`)}
                data-testid="file-btn-test"
                variant="naked"
                startIcon={<FileUploadIcon />}
                onClick={handleButtonClick}
                sx={{ fontWeight: 'bold', fontSize: '14px' }}
              >
                {t(`${i18nBlockKey}.replaceFile`)}
              </Button>
            )}
          </Box>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            p={{ xs: 2, sm: 0 }}
            spacing={2}
            mt={3}
            justifyContent="space-between"
          >
            <Button data-testid="back-btn-test" variant="outlined" onClick={handleBackNavigation}>
              {t('commons.backBtn')}
            </Button>
            <Button data-testid="continue-btn-test" variant="contained" onClick={handleAction}>
              {t('commons.continueBtn')}
            </Button>
          </Stack>
        </Box>
      </Box>
      <AlertComponent
        isOpen={errorAlert.isOpen}
        data-testid="alert-component"
        error
        message={errorAlert.message}
        contentStyle={{ right: '20px' }}
      />
    </>
  );
};

export default FileUploadAction;
