import { Box, Typography, Button } from '@mui/material';
import { TitleBox } from '@pagopa/selfcare-common-frontend/lib';
import AlertComponent, { AlertProps } from '../../components/Alert/AlertComponent';
import AlertListComponent from '../../components/Alert/AlertListComponent';
import { useScopedTranslation } from '../../hooks/useScopedTranslation';
import QrCodeIcon from '@mui/icons-material/QrCode';
import { DynamicTable } from '../../components/DynamicTable/DynamicTable';
import { DynamicFilters } from '../../components/DynamicFilters/DynamicFilters';
import DynamicDrawer from '../../components/DynamicDrawer/DynamicDrawer';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FieldConfigDef, FilterConfigDef } from '../../utils/types';
import { theme } from '@pagopa/mui-italia';
import { PointOfSaleTransactionDTO } from '../../api/generated/data-contracts';
import { generatePath, useNavigate, useParams } from 'react-router-dom';
import { usePagination } from '../../hooks/usePagination';
import { useInitiativeStatusAction } from '../../hooks/useInitiativeStatusAction';
import { TransactionsModal } from './TransactionsModal';
import { fetchTransactions, FetchTransactionsProps, modifyDocument } from './transactionsUtils';
import { useAlertsCleaner } from '../../hooks/useAlertsCleaner';
import { getButtons } from './transactionsButtonsConfig';
import { useTransactions } from '../../hooks/useTransactions';
import ROUTES from '../../routes';
import { trackAnalytics } from '../../services/analyticsService';
import { utilsStore } from '../../store/utilsStore';

const TransactionsManagement = () => {
    const { initiativeId } = useParams()
    const navigate = useNavigate()
    const transactionAuthorized = utilsStore((store) => store.transactionAuthorized);
    const refundUpload = utilsStore((store) => store.refundUpload);
    const reverseUpload = utilsStore((store) => store.reverseUpload);
    const store = useMemo(() =>
        ({ transactionAuthorized, refundUpload, reverseUpload }),
        [refundUpload, reverseUpload, transactionAuthorized])
    const { isActionPermitted } = useInitiativeStatusAction(initiativeId);
    const { t, config } = useScopedTranslation()
    const filtersDef = config<Array<FilterConfigDef>>('pages.purchaseManagement.transactionsTable.filters')
    const columnsDef = config<Array<FieldConfigDef>>('pages.purchaseManagement.transactionsTable.columns')

    const { state, dispatch } = usePagination({ field: "trxChargeDate", sort: "desc" })
    const { page, pageSize, sortModel, totalElements } = state

    const [filters, setFilters] = useState<Record<string, string>>({})
    const [transactionsList, setTransactionsList] = useState<Array<PointOfSaleTransactionDTO>>([])
    const [isTransactionsListLoading, setIsTransactionsListLoading] = useState(true)
    const [modal, setModal] = useState<"cancel" | "capture" | "reverse">()
    const [alertsList, setAlertsList] = useState<Record<string, AlertProps>>({})
    const [keysToRemove, setKeysToRemove] = useState<Array<string>>([])
    const { alertsCleaner } = useAlertsCleaner()

    const {
        mappedTransactionsList,
        mappedFieldsDef,
        isPdfLoading,
        isDrawerOpen,
        selectedTransaction,
        setIsDrawerOpen,
        alert,
        setAlert
    } = useTransactions({ initiativeId, transactionsList })

    const fetchTransactionsProps = useMemo(() => {
        const [model] = sortModel
        const params: FetchTransactionsProps['params'] = {
            size: pageSize,
            page,
            ...filters,
            ...(sortModel.length ? { sort: `${model?.field},${model?.sort}` as FetchTransactionsProps['params']['sort'] } : {}),
        }
        return {
            initiativeId,
            setTransactionsList,
            setIsLoading: setIsTransactionsListLoading,
            setAlertsList,
            setKeysToRemove,
            dispatch,
            params
        }
    }, [dispatch, filters, initiativeId, page, pageSize, sortModel])

    const modifyDocumentProps = useMemo(() => ({
        initiativeId,
        trxId: selectedTransaction?.id,
        docNumber: selectedTransaction?.docNumber,
        status: selectedTransaction?.status,
        navigate
    }), [initiativeId, navigate, selectedTransaction?.docNumber, selectedTransaction?.id, selectedTransaction?.status])

    const handleRedirect = useCallback((path: string) => {
        if (path === ROUTES.REVERSE) return modifyDocument({ type: 'reverse', ...modifyDocumentProps })
        const replaceValuesObj = {
            initiativeId: initiativeId,
            trxId: selectedTransaction?.id
        }
        navigate(generatePath(path, replaceValuesObj))
    }, [initiativeId, navigate, selectedTransaction?.id, modifyDocumentProps]);

    const handleModal = useCallback((key: "cancel" | "capture" | "reverse") => {
        setIsDrawerOpen(false);
        setModal(key)
    }, [setIsDrawerOpen])

    useEffect(() => {
        fetchTransactions(fetchTransactionsProps);
    }, [fetchTransactionsProps]);

    useEffect(() => {
        if (!keysToRemove.length) return;
        alertsCleaner({ keysToRemove, setAlertsList });
        setKeysToRemove([]);
    }, [alertsCleaner, keysToRemove, setAlertsList]);

    useEffect(() => {
        if (!store) return;
        Object.entries(store).forEach(([key, value]) => {
            if (value) {
                const successAlert = {
                    isOpen: true,
                    message: `pages.purchaseManagement.feedbackMessages.success.${key}`,
                };
                setAlertsList((prev) => (prev?.[key]?.isOpen ? prev : { ...prev, [key]: successAlert }));
                setKeysToRemove((prev) => (prev.includes(key) ? prev : [...prev, key]));
                utilsStore.setState({ [key]: false });
            }
        })
    }, [store]);

    return (
        <Box>
            <Box mt={2} mb={4} display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                <TitleBox
                    title={t('pages.purchaseManagement.title')}
                    variantTitle="h4"
                    subTitle={t('pages.purchaseManagement.subtitle')}
                    variantSubTitle="body2"
                    mbTitle={2}
                    mtTitle={0}
                    mbSubTitle={2}
                />
                <Button
                    variant='contained'
                    size='small'
                    sx={{ textWrap: 'nowrap' }}
                    startIcon={<QrCodeIcon />}
                    disabled={!isActionPermitted}
                    className='mp-no-track'
                    onClick={() => {
                        if (isActionPermitted) {
                            navigate(generatePath(ROUTES.ACCEPT_DISCOUNT, { initiativeId: initiativeId }))
                            trackAnalytics("couponAcceptanceUXStartFlow")
                        }
                    }}
                >
                    {t('pages.purchaseManagement.ctaLabel')}
                </Button>
            </Box>
            <Typography variant="h6" paddingBottom="1rem">{t('pages.purchaseManagement.tableTitle')}</Typography>
            <Box>
                {(!!mappedTransactionsList?.length || !!Object.keys(filters)?.length) &&
                    <DynamicFilters
                        filtersDef={filtersDef}
                        filters={filters}
                        setFilters={(filters) => {
                            dispatch({ type: 'setPagination', page: 0 })
                            setFilters(filters)
                        }}
                    />
                }
                <Box marginTop="1rem">
                    <DynamicTable
                        emptyText={t('pages.purchaseManagement.noTransactions')}
                        columnsDef={columnsDef}
                        rows={mappedTransactionsList}
                        isEmpty={!mappedTransactionsList?.length}
                        getRowId={row => row.id}
                        sortingMode='server'
                        paginationMode="server"
                        sortModel={sortModel}
                        paginationModel={{ page, pageSize }}
                        onPaginationModelChange={model => dispatch({ type: 'setPagination', ...model })}
                        onSortModelChange={(sortModel) => dispatch({ type: 'setSortModel', sortModel })}
                        rowCount={totalElements || 0}
                        isLoading={isTransactionsListLoading}
                        rowsDividerColor={theme.palette.divider}
                    />
                </Box>
                <DynamicDrawer
                    fieldsDef={mappedFieldsDef}
                    isOpen={isDrawerOpen}
                    setIsOpen={() => {
                        setIsDrawerOpen(false)
                        setAlert(prev => ({ ...prev, isOpen: false }))
                    }}
                    title={t('pages.purchaseManagement.drawer.title')}
                    fieldsValues={{ ...selectedTransaction, isLoading: isPdfLoading }}
                    buttons={selectedTransaction &&
                        getButtons[selectedTransaction.status]?.({ isActionPermitted, handleModal, handleRedirect, modifyDocumentProps })
                            .map(({ title, ...button }) => ({ ...button, title: t(title) }))}
                />
            </Box>
            <AlertComponent
                containerStyle={{
                    height: 'fit-content',
                    position: 'fixed',
                    bottom: '20px',
                    right: '20px',
                    zIndex: '1400',
                }}
                contentStyle={{ position: 'unset', bottom: '0', right: '0' }}
                {...alert}
                title={t(alert.title)}
                message={t(alert.message)}
            />
            <AlertListComponent
                containerStyle={{ position: 'fixed', bottom: 20, right: 20, height: 'fit-content' }}
                contentStyle={{ position: 'static' }}
                alertList={Object.values(alertsList).map(({ message, ...rest }) => ({ ...rest, message: t(message) }))}
            />
            <TransactionsModal
                selectedTransaction={selectedTransaction}
                setOpenDrawer={setIsDrawerOpen}
                setAlert={setAlert}
                setAlertsList={setAlertsList}
                setKeysToRemove={setKeysToRemove}
                fetchTransactionsParams={fetchTransactionsProps}
                handleRedirect={handleRedirect}
                modal={modal}
                setModal={setModal}
            />
        </Box>
    );
}

export default TransactionsManagement;