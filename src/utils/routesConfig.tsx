import { ReactNode } from "react";
import ROUTES from "../routes";
import { InitiativesList } from "../pages/initiativesList/InitiativesList";
import AcceptDiscount from "../pages/acceptDiscount/AcceptDiscount";
import SummaryAcceptDiscount from "../pages/summaryAcceptDiscount/SummaryAcceptDiscount";
import RefundManagement from "../pages/refundManagement/RefundManagement";
import PurchaseManagement from "../pages/purchaseManagement/PurchaseManagement";
import Profile from "../pages/profile/Profile";
import Products from "../pages/products/Products";
import Reverse from "../pages/reverse/Reverse";
import Refund from "../pages/refund/Refund";
import ModifyDocument from "../pages/modifyDocument/ModifyDocument";

type ConfigProps = {
  key: string;
  route: string;
  render: () => ReactNode;
};

export const routesConfig: Array<ConfigProps> = [
  {
    key: 'initiativeOverview',
    route: ROUTES.INITIATIVES_LIST,
    render: () => <InitiativesList />,
  },
  {
    key: 'acceptDiscount',
    route: ROUTES.ACCEPT_DISCOUNT,
    render: () => <AcceptDiscount />,
  },
  {
    key: 'summaryAcceptDiscount',
    route: ROUTES.ACCEPT_DISCOUNT_SUMMARY,
    render: () => <SummaryAcceptDiscount />,
  },
  {
    key: 'refundManagement',
    route: ROUTES.REFUNDS_MANAGEMENT,
    render: () => <RefundManagement />,
  },
  {
    key: 'purchaseManagement',
    route: ROUTES.BUY_MANAGEMENT,
    render: () => <PurchaseManagement />,
  },
  {
    key: 'profile',
    route: ROUTES.PROFILE,
    render: () => <Profile />,
  },
  {
    key: 'products',
    route: ROUTES.PRODUCTS,
    render: () => <Products />,
  },
  {
    key: 'reverse',
    route: ROUTES.REVERSE,
    render: () => <Reverse />,
  },
  {
    key: 'refund',
    route: ROUTES.REFUND,
    render: () => <Refund />,
  },
  {
    key: 'modifyDocument',
    route: ROUTES.MODIFY_DOCUMENT,
    render: () => <ModifyDocument />,
  }
];
