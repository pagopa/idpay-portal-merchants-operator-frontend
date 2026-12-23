import { useMemo, useState } from "react"
import { FieldConfigDef } from "../utils/types"
import { PointOfSaleTransactionDTO } from "../api/generated/data-contracts"
import { plainObj } from "../utils/helpers"
import { downloadInvoice, DownloadPdfProps, downloadPreviewPdf } from "../pages/transactionsManagement/transactionsUtils"
import { AlertProps } from "../components/Alert/AlertComponent"
import { useAutoResetBanner } from "./useAutoResetBanner"
import ReceiptLong from '@mui/icons-material/ReceiptLong';
import DescriptionIcon from '@mui/icons-material/Description';
import { useScopedTranslation } from "./useScopedTranslation"

type Props = {
    initiativeId: string
    transactionsList: Array<PointOfSaleTransactionDTO>
}

export const useTransactions = ({ initiativeId, transactionsList }: Props) => {
    const { config, t } = useScopedTranslation()
    const fieldsDef = config<Array<FieldConfigDef>>('pages.purchaseManagement.drawer')
    const [mappedFieldsDef, setMappedFieldsDef] = useState<Array<FieldConfigDef>>(fieldsDef)
    const [isPdfLoading, setIsPdfLoading] = useState(false)
    const [alert, setAlert] = useState<AlertProps>({})
    const [isDrawerOpen, setIsDrawerOpen] = useState(false)
    const [selectedTransaction, setSelectedTransaction] = useState(null)

    useAutoResetBanner([[alert.isOpen, (value: boolean) => setAlert(prev => ({ ...prev, isOpen: value }))]])

    const mappedTransactionsList = useMemo(() => {
        return transactionsList.map((trx) => {
            const plainedTrx = plainObj(trx)
            const isDowloadVisible = plainedTrx?.status !== 'CANCELLED'
            const isNotConfirmed = plainedTrx?.status === 'CAPTURED' || plainedTrx?.status === 'AUTHORIZED'
            const mappedFieldsDef = fieldsDef.flatMap<FieldConfigDef>(field => {
                if (field.field === 'status' && plainedTrx.rewardBatchTrxStatus) {
                    return [field, { field: 'rewardBatchTrxStatus', headerName: 'commons.verificationStatus', cell: { type: 'text', tooltip: true, bold: true } }]
                }
                if (field.cell.type !== 'download') return [field]
                if (!isDowloadVisible) return []
                if (isNotConfirmed) return [field]
                const documentType = plainedTrx.status === 'REFUNDED' ? 'creditNote' : 'invoice'
                const label = 'pages.purchaseManagement.drawer.' + documentType
                return [
                    { field: 'docNumber', headerName: label + 'Number', cell: { ...field.cell, type: 'text' } },
                    { ...field, field: 'filename', headerName: label }
                ]
            })

            const downloadProps: DownloadPdfProps = {
                initiativeId,
                transaction: trx,
                setIsLoading: setIsPdfLoading,
                setAlert
            }

            return {
                ...plainedTrx,
                rewardBatchTrxStatus: plainedTrx.rewardBatchTrxStatus && t('commons.verification.' + plainedTrx.rewardBatchTrxStatus),
                onClick: () => isDowloadVisible && (isNotConfirmed ? downloadPreviewPdf(downloadProps) : downloadInvoice(downloadProps)),
                icon: isNotConfirmed ? DescriptionIcon : ReceiptLong,
                value: isDowloadVisible && (isNotConfirmed ? `${plainedTrx?.trxCode}_preautorizzazione.pdf` : plainedTrx?.filename),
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
    }, [fieldsDef, initiativeId, transactionsList, t])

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