import { Box, Button, Typography } from "@mui/material"
import ModalComponent from "../../components/Modal/ModalComponent"
import { useScopedTranslation } from "../../hooks/useScopedTranslation"
import { formatEuro } from "../../utils/helpers"
import { PointOfSaleTransactionDTO } from "../../api/generated/data-contracts"
import ROUTES from "../../routes"
import { useParams } from "react-router-dom"
import { capturePayment, deleteTransactionInProgress } from "../../services/merchantService"
import { useCallback } from "react"
import { AlertProps } from "../../components/Alert/AlertComponent"
import { fetchTransactions, FetchTransactionsProps } from "./transactionsUtils"
import { trackAnalytics } from "../../services/analyticsService"

type Props = {
    modal: "cancel" | "capture" | "reverse"
    setModal: (key?: "cancel" | "capture" | "reverse") => void
    selectedTransaction: PointOfSaleTransactionDTO & { productName: string }
    setOpenDrawer: (value: boolean) => void
    setAlert: React.Dispatch<React.SetStateAction<AlertProps>>
    setAlertsList: (callback: (value: Record<string, AlertProps>) => Record<string, AlertProps>) => void
    setKeysToRemove: (callback: (value: Array<string>) => Array<string>) => void
    handleRedirect: (path: string) => void
    fetchTransactionsParams: FetchTransactionsProps
}

export const TransactionsModal = ({ modal, setModal, selectedTransaction, setOpenDrawer, setAlert, setAlertsList, setKeysToRemove, handleRedirect, fetchTransactionsParams }: Props) => {
    const { initiativeId } = useParams()
    const { t } = useScopedTranslation()

    const transactionAction = useCallback(async (action: 'cancel' | 'capture' | 'reverse') => {
        const apiCallMap = {
            cancel: () => deleteTransactionInProgress(initiativeId, selectedTransaction?.id),
            capture: () => capturePayment(initiativeId, { trxCode: selectedTransaction?.trxCode }),
            reverse: () => handleRedirect(ROUTES.REVERSE)
        }
        try {
            await apiCallMap[action]();
            if (action === 'reverse') return;
            setAlert(prev => ({ ...prev, isOpen: false }));
            setOpenDrawer(false);
            const successAlert = {
                isOpen: true,
                message: `pages.purchaseManagement.feedbackMessages.success.${action}`
            }
            setAlertsList(prev => (!prev?.[action]?.isOpen ? { ...prev, [action]: successAlert } : prev))
            setKeysToRemove(prev => !prev.includes(action) ? [...prev, action] : prev)
            if (action === 'capture') {
                trackAnalytics("couponPaymentUXSuccess")
            }
        } catch {
            setAlert({
                isOpen: true,
                error: true,
                message: `pages.purchaseManagement.feedbackMessages.errors.${action}`
            })
            setOpenDrawer(true);
            return;
        } finally {
            setModal();
        }
        await fetchTransactions(fetchTransactionsParams);
    }, [fetchTransactionsParams, handleRedirect, initiativeId, selectedTransaction?.id, selectedTransaction?.trxCode, setAlert, setAlertsList, setKeysToRemove, setModal, setOpenDrawer]);

    return <ModalComponent
        open={!!modal}
        onClose={() => setModal()}
    >
        <Box display={'flex'} flexDirection={'column'} gap={2}>
            <Typography variant="h6">
                {t(`pages.purchaseManagement.modal.${modal}.title`)}
            </Typography>
            <Typography variant="body1" sx={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                {t(`pages.purchaseManagement.modal.${modal}.description`,
                    {
                        amount: formatEuro(selectedTransaction?.residualAmountCents),
                        product: selectedTransaction?.productName
                    }
                )}
                {modal === "capture" && <Typography display="inline" variant="body1" fontWeight="bold">"{t(`pages.purchaseManagement.modal.${modal}.detail`)}"</Typography>}.
            </Typography>
        </Box>
        <Box display={'flex'} justifyContent={'flex-end'} gap={2} mt={4}>
            <Button
                variant="outlined"
                onClick={() => {
                    setModal()
                    setOpenDrawer(true);
                }}
            >
                {t(`pages.purchaseManagement.modal.${modal}.exitBtn`)}
            </Button>
            <Button
                variant="contained"
                onClick={() => transactionAction(modal)}
            >
                {t(`pages.purchaseManagement.modal.${modal}.confirmBtn`)}
            </Button>
        </Box>
    </ModalComponent>
}