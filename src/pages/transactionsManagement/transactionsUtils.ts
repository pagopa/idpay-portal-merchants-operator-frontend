import ROUTES from "../../routes"
import { authStore } from "../../store/authStore"
import { DecodedJwtToken } from "../../utils/types"
import { jwtDecode } from "jwt-decode"
import { downloadInvoiceFileApi, getInProgressTransactions, getPreviewPdf } from "../../services/merchantService"
import { PointOfSaleTransactionDTO } from "../../api/generated/data-contracts"
import { AlertProps } from "../../components/Alert/AlertComponent"
import { Dispatch } from "react"
import { PaginationAction } from "../../hooks/usePagination"
import { MerchantApi } from "../../api/MerchantsApiClient"
import { generatePath, NavigateFunction } from "react-router-dom"
import { downloadFileFromBase64 } from "../../utils/helpers"

export type FetchTransactionsProps = {
    initiativeId: string
    setTransactionsList: (value: Array<PointOfSaleTransactionDTO>) => void
    setIsLoading: (value: boolean) => void
    setAlertsList: (callback: (value: Record<string, AlertProps>) => Record<string, AlertProps>) => void
    dispatch: Dispatch<PaginationAction>
    params: Parameters<typeof MerchantApi.getInProgressTransactions>[2]
    setKeysToRemove: (callback: (value: Array<string>) => Array<string>) => void
}

export const fetchTransactions = async ({ initiativeId, setTransactionsList, setIsLoading, setAlertsList, dispatch, params, setKeysToRemove }: FetchTransactionsProps) => {
    const token = authStore.getState().token;
    const decodeToken: DecodedJwtToken = jwtDecode(token)
    setIsLoading(true);
    try {
        const { content, totalElements } = await getInProgressTransactions(initiativeId, decodeToken?.point_of_sale_id, params);
        setTransactionsList(content);
        dispatch({ type: 'setTotalElements', totalElements })
    } catch {
        const genericError = {
            isOpen: true,
            error: true,
            message: 'pages.purchaseManagement.feedbackMessages.errors.generic'
        }
        setAlertsList(prev => (!prev?.genericError?.isOpen ? { ...prev, genericError } : prev))
        setKeysToRemove(prev => !prev.includes('genericError') ? [...prev, 'genericError'] : prev)
    } finally {
        setIsLoading(false)
    }
}

export type ModifyDocumentProps = {
    type: "reverse" | "modify"
    initiativeId: string
    trxId: string
    docNumber?: string
    navigate: NavigateFunction
}

export const modifyDocument = ({ type, initiativeId, trxId, docNumber = '', navigate }: ModifyDocumentProps) => {
    const replaceValuesObj = {
        initiativeId: initiativeId,
        trxId: trxId,
        ...(type === "modify" && { fileDocNumber: btoa(docNumber) })
    }
    const navigateMap = {
        reverse: () => navigate(generatePath(ROUTES.REVERSE, replaceValuesObj), {
            state: { backTo: generatePath(ROUTES.BUY_MANAGEMENT, { initiativeId: initiativeId }) }
        }),
        modify: () => navigate(generatePath(ROUTES.MODIFY_DOCUMENT, replaceValuesObj))
    }
    navigateMap?.[type]()
}

export type DownloadPdfProps = {
    initiativeId: string
    //TO DO Remove "& {invoiceFile: Record<string, string>}" after swagger update
    transaction: PointOfSaleTransactionDTO & {invoiceFile: Record<string, string>}
    setIsLoading: (value: boolean) => void
    setAlert: (value: AlertProps) => void
}

export const downloadInvoice = async ({ initiativeId, transaction, setIsLoading, setAlert }: DownloadPdfProps) => {
    const token = authStore.getState().token;
    const decodedToken: DecodedJwtToken = jwtDecode(token);
    setIsLoading(true);
    const pdfError = {
        isOpen: true,
        error: true,
        title: 'pages.purchaseManagement.errors.downloadPdfTitle',
        message: 'pages.purchaseManagement.errors.downloadPdf'
    }
    try {
        const { invoiceUrl } = await downloadInvoiceFileApi(
            initiativeId,
            decodedToken?.point_of_sale_id,
            transaction?.id
        );
        const filename = transaction?.invoiceFile?.filename || 'fattura.pdf';
        if (!invoiceUrl) {
            setAlert(pdfError);
            return;
        }
        const documentResponse = await fetch(invoiceUrl);
        if (!documentResponse.ok) {
            setAlert(pdfError);
            return;
        }
        const blobUrl = URL.createObjectURL(await documentResponse.blob());
        const link = document.createElement('a');
        link.classList.add('name:download-file');
        link.href = blobUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
        link.remove();
    } catch {
        setAlert(pdfError);
    } finally {
        setIsLoading(false);
    }
}

export const downloadPreviewPdf = async ({ initiativeId, transaction, setIsLoading, setAlert }: DownloadPdfProps) => {
    setIsLoading(true);
    try {
        const response = await getPreviewPdf(initiativeId, transaction?.id);
        downloadFileFromBase64(response.data, `${transaction.trxCode}_preautorizzazione.pdf`);
    } catch {
        const pdfError = {
            isOpen: true,
            error: true,
            message: 'pages.purchaseManagement.feedbackMessages.errors.previewPdf'
        }
        setAlert(pdfError);
    } finally {
        setIsLoading(false);
    }
}