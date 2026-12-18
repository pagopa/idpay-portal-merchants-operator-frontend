import { ButtonProps } from "@mui/material"
import { trackAnalytics } from "../../services/analyticsService"
import ROUTES from "../../routes"
import { modifyDocument, ModifyDocumentProps } from "./transactionsUtils"

type GetButtonsProps = {
    isActionPermitted?: boolean,
    handleModal: (value: string) => void
    handleRedirect: (value: string) => void
    modifyDocumentProps: Omit<ModifyDocumentProps, 'type'>
}

export const getButtons: Record<string, (props: GetButtonsProps) => Array<ButtonProps>> = {
    AUTHORIZED: ({ isActionPermitted, handleModal }) => [
        {
            variant: 'contained',
            fullWidth: true,
            disabled: !isActionPermitted,
            onClick: () => isActionPermitted && handleModal("capture"),
            title: 'pages.purchaseManagement.drawer.confirmPayment'
        },
        {
            fullWidth: true,
            disabled: !isActionPermitted,
            onClick: () => isActionPermitted && handleModal("cancel"),
            color: "error",
            title: 'pages.purchaseManagement.drawer.cancellPayment'
        }
    ],
    CAPTURED: ({ isActionPermitted, handleModal, handleRedirect }) => [
        {
            variant: "contained",
            fullWidth: true,
            disabled: !isActionPermitted,
            className: 'mp-no-track',
            onClick: () => {
                if (isActionPermitted) {
                    handleRedirect(ROUTES.REFUND)
                    trackAnalytics("UXLoadInvoiceStartFlow")
                }
            },
            title: 'pages.purchaseManagement.drawer.requestRefund'
        },
        {
            fullWidth: true,
            disabled: !isActionPermitted,
            onClick: () => isActionPermitted && handleModal("reverse"),
            color: "primary",
            title: 'pages.purchaseManagement.drawer.refund'
        }
    ],
    INVOICED: ({ isActionPermitted, modifyDocumentProps }) => [
        {
            disabled: !isActionPermitted,
            variant: "contained",
            fullWidth: true,
            onClick: () => isActionPermitted && modifyDocument({type: 'modify', ...modifyDocumentProps}),
            title: 'pages.purchaseManagement.drawer.modifyDocument'
        },
        {
            fullWidth: true,
            disabled: !isActionPermitted,
            onClick: () => isActionPermitted && modifyDocument({type: 'reverse', ...modifyDocumentProps}),
            title: 'pages.purchaseManagement.drawer.refund'
        }
    ],
}
