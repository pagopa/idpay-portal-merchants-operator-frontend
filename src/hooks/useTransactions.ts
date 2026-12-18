import { useMemo, useState } from "react"
import { FieldConfigDef } from "../utils/types"
import { PointOfSaleTransactionDTO } from "../api/generated/data-contracts"
import { plainObj } from "../utils/helpers"
import { downloadInvoice, DownloadPdfProps, downloadPreviewPdf } from "../pages/transactionsManagement/transactionsUtils"
import { AlertProps } from "../components/Alert/AlertComponent"
import { useAutoResetBanner } from "./useAutoResetBanner"
import DescriptionIcon from '@mui/icons-material/Description';
import { useScopedTranslation } from "./useScopedTranslation"

type Props = {
    initiativeId: string
    transactionsList: Array<PointOfSaleTransactionDTO>
}

export const useTransactions = ({ initiativeId, transactionsList }: Props) => {
    const { config } = useScopedTranslation()
    const fieldsDef = config<Array<FieldConfigDef>>('pages.purchaseManagement.drawer')
    const [mappedFieldsDef, setMappedFieldsDef] = useState<Array<FieldConfigDef>>(fieldsDef)
    const [isPdfLoading, setIsPdfLoading] = useState(false)
    const [alert, setAlert] = useState<AlertProps>({})
    const [isDrawerOpen, setIsDrawerOpen] = useState(false)
    const [selectedTransaction, setSelectedTransaction] = useState(null)

    useAutoResetBanner([[alert, (value: boolean) => setAlert(prev => ({ ...prev, isOpen: value }))]])

    const mappedTransactionsList = useMemo(() => {
        return transactionsList.map((trx) => {
            const plainedTrx = plainObj(trx)
            const isDowloadVisible = plainedTrx?.status !== 'CANCELLED'
            const isNotConfirmed = plainedTrx?.status === 'CAPTURED' || plainedTrx?.status === 'AUTHORIZED'
            const mappedFieldsDef = fieldsDef.reduce((acc, field) => {
                return [...acc, ...((field?.field === "docNumber" || field?.field === "filename") && isDowloadVisible ? [{ ...field, headerName: `${field?.headerName}.${plainedTrx?.status?.toLowerCase()}` }] :
                    (field?.field === "docNumber" || field?.field === "filename" || field?.cell?.type === "download") && !isDowloadVisible ? [] : [field])]
            }, [])

            const downloadProps: DownloadPdfProps = {
                initiativeId,
                transaction: plainedTrx,
                setIsLoading: setIsPdfLoading,
                setAlert
            }

            return {
                ...plainedTrx,
                onClick: () => isDowloadVisible && (isNotConfirmed ? downloadPreviewPdf(downloadProps) : downloadInvoice(downloadProps)),
                icon: DescriptionIcon,
                value: isDowloadVisible && (isNotConfirmed ? `${plainedTrx?.trxCode}_preautorizzazione.pdf` : plainedTrx?.trxCode),
                action: {
                    icon: "arrow",
                    onClick: (row) => {
                        setMappedFieldsDef(mappedFieldsDef)
                        setIsDrawerOpen(true);
                        setSelectedTransaction(row)
                    }
                }
            }
        })
    }, [fieldsDef, initiativeId, transactionsList])

    return {
        mappedTransactionsList,
        mappedFieldsDef,
        isPdfLoading,
        isDrawerOpen,
        setIsDrawerOpen,
        alert,
        setAlert,
        selectedTransaction
    }
}