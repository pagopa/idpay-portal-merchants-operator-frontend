import { GridColDef } from "@mui/x-data-grid";
import { StatusChipConfigProps } from "../components/StatusChip/StatusChip";

export interface JwtUser {
  id?: string;
  username?: string;
  lastName?: string;
  email?: string;
  firstName?: string;
  emailVerified?: boolean;
  userProfileMetadata?: object;
}

export interface LoggedUser {
    sub: string,
    email_verified: boolean,
    name: string,
    merchant_id: string,
    preferred_username: string,
    given_name: string,
    family_name: string,
    email: string,
    point_of_sale_id: string
}

export interface GetProductsParams {
  productName?: string;
  fullProductName?: string;
  status?: string;
  page?: number;
  size?: number;
  sort?: string;
  category?: string;
  eprelCode?: string;
  gtinCode?: string;
  productFileId?: string;
  organizationId?: string;
}

export interface PaginationResponse {
  pageNo: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  content: unknown[];
}

export interface GetProcessedTransactionsFilters {
  fiscalCode?: string;
  productGtin?: string;
  trxCode?: string;
  status?: string;
}

export interface PaginationExtendedModel {
  page: number;
  pageSize: number;
  totalElements?: number;
}

export interface DecodedJwtToken {
  exp: number;
  iat: number;
  auth_time: number;
  jti: string;
  iss: string;
  aud: string;
  sub: string;
  typ: string;
  azp: string;
  sid: string;
  acr: string;
  'allowed-origins': string[];
  realm_access: {
    roles: string[];
  };
  resource_access: {
    account: {
      roles: string[];
    };
  };
  scope: string;
  email_verified: boolean;
  name: string;
  preferred_username: string;
  merchant_id: string;
  given_name: string;
  family_name: string;
  email: string;
  point_of_sale_id: string;
}

export interface transactionInProgreessDTO {
  additionalProperties: {
    productCategory: string;
    productGtin: string;
    productName: string;
  };
  channel: string;
  effectiveAmountCents: number;
  fiscalCode: string;
  id: string;
  residualAmountCents: number;
  rewardAmountCents: number;
  splitPayment: boolean;
  status: string;
  trxCode: string;
  trxDate: string;
  trxExpirationSeconds: number;
  updateDate: string;
}

export type FormatDateProps = {
  locale?: string,
  options?: Record<string, string>
}

export type FieldConfigDef = Omit<GridColDef, 'renderCell'> & { cell: {type: string, tooltip?: boolean, bold?: boolean, context?: string, options?: Record<string, string>} }

export type StatusEnumConfigDef = Record<string, Record<string, StatusChipConfigProps>>

export type TemplateConfigDef = Array<{value: string, label: string}>

export type FilterConfigDef = {
  id: string;
  type: 'select' | 'text';
  label?: string;
  template?: string;
  context?: string;
  defaultValue?: string;
  regEx?: string;
  pattern?: {value: string, flag?: string};
  message?: string;
  inputProps?: Record<string, unknown>;
  options?: Array<Record<string, string>>;
}

export type PreviewPaymentParams = {
  gtinCode: string;
  productName: string;
  amountCents: string;
  discountCode: string;
}

export type FormFieldsConfigDef = {
  field?: string;
  type?: "autocomplete" | "amount" | "text";
  key?: string;
  required?: boolean;
  title?: string;
  description?: string;
  label?: string;
  placeholder?: string;
  apiFields?: Array<string>;
}

export type SummaryFieldConfigDef = {
  field: string;
  source?: 'additionalProperties';
  label: string;
  type: 'text' | 'date' | 'euro' | 'chip';
  valueKey?: string;
  uppercase?: boolean;
  verified?: boolean;
}

export type SummarySectionConfigDef = {
  id: string;
  title: string;
  verified?: boolean;
  fields: Array<SummaryFieldConfigDef>;
}
