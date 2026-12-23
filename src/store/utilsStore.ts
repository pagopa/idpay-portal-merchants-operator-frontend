import { create } from 'zustand';

type UtilsStoreState = {
  transactionAuthorized: boolean;
  setTransactionAuthorized: (value: boolean) => void;
  refundUpload: boolean;
  setRefundUpload: (value: boolean) => void;
  reverseUpload: boolean;
  setReverseUpload: (value: boolean) => void
};

export const utilsStore = create<UtilsStoreState>((set) => ({
  transactionAuthorized: false,
  setTransactionAuthorized: (value: boolean) => set({ transactionAuthorized: value }),
  refundUpload: false,
  setRefundUpload: (value: boolean) => set({ refundUpload: value }),
  reverseUpload: false,
  setReverseUpload: (value: boolean) => set({ reverseUpload: value }),
}));
