import { GridSortModel } from '@mui/x-data-grid'
import { useReducer } from 'react'

const defaultPageSize = Number(import.meta.env.VITE_PAGINATION_SIZE) || 10

export type PaginationState = {
  page: number
  pageSize: number
  sortModel: GridSortModel
  totalElements: number
}

export type PaginationAction =
  | { type: 'setPagination'; page: number; pageSize?: number }
  | { type: 'setSortModel'; sortModel: GridSortModel }
  | { type: 'setTotalElements'; totalElements: number }

const handlers: Record<string, (state: PaginationState, action: Record<string, unknown>) => PaginationState> = {
  setPagination: (state, action) => ({
    ...state,
    page: action.page as number,
    pageSize: action?.pageSize as number ?? state.pageSize,
  }),
  setSortModel: (state, action) => ({
    ...state,
    sortModel: action.sortModel as GridSortModel,
    page: 0,
  }),
  setTotalElements: (state, action) => ({
    ...state,
    totalElements: action.totalElements as number
  }),
}

const paginationReducer = (state: PaginationState, action: PaginationAction): PaginationState => {
  return handlers?.[action.type]?.(state, action) ?? state
}

export const usePagination = ({ field, sort }: { field?: string; sort?: 'asc' | 'desc' } = {}) => {
  const [state, dispatch] = useReducer(paginationReducer, {
    page: 0,
    pageSize: isNaN(defaultPageSize) ? 10 : defaultPageSize,
    sortModel: [...(field && sort ? [{ field, sort }] : [])],
    totalElements: 0,
  })

  return { state, dispatch }
}