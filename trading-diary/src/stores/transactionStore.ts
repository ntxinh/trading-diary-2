import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Transaction, TransactionFilters, PaginationParams } from '@/types';

interface TransactionState {
  // List page state
  transactions: Transaction[];
  filters: TransactionFilters;
  pagination: PaginationParams;
  loading: boolean;
  error: string | null;
  total: number;
  
  // Input page state
  lastUsedTicker: string;
  lastUsedBroker: string;
  lastRound: number;
  
  // Actions
  setTransactions: (transactions: Transaction[]) => void;
  setFilters: (filters: TransactionFilters) => void;
  setPagination: (pagination: Partial<PaginationParams>) => void;
  addTransaction: (transaction: Transaction) => void;
  updateTransaction: (id: string, transaction: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  updateLastUsed: (broker: string, ticker: string, round: number) => void;
  resetFilters: () => void;
  setTotal: (total: number) => void;
}

const defaultPagination: PaginationParams = {
  page: 1,
  limit: 20,
  sortBy: 'date',
  sortOrder: 'desc',
};

export const useTransactionStore = create<TransactionState>()(
  persist(
    (set) => ({
      transactions: [],
      filters: {},
      pagination: defaultPagination,
      loading: false,
      error: null,
      total: 0,
      lastUsedTicker: '',
      lastUsedBroker: 'Binance',
      lastRound: 1,
      
      setTransactions: (transactions) => set({ transactions }),
      setFilters: (filters) => set((state) => ({
        filters: { ...state.filters, ...filters },
        pagination: { ...state.pagination, page: 1 },
      })),
      setPagination: (pagination) => set((state) => ({
        pagination: { ...state.pagination, ...pagination },
      })),
      addTransaction: (transaction) => set((state) => ({
        transactions: [transaction, ...state.transactions],
      })),
      updateTransaction: (id, transaction) => set((state) => ({
        transactions: state.transactions.map((t) =>
          t.id === id ? { ...t, ...transaction } : t
        ),
      })),
      deleteTransaction: (id) => set((state) => ({
        transactions: state.transactions.filter((t) => t.id !== id),
        total: state.total - 1,
      })),
      setLoading: (loading) => set({ loading }),
      setError: (error) => set({ error }),
      updateLastUsed: (broker, ticker, round) => set({
        lastUsedBroker: broker,
        lastUsedTicker: ticker,
        lastRound: round,
      }),
      resetFilters: () => set({
        filters: {},
        pagination: defaultPagination,
      }),
      setTotal: (total) => set({ total }),
    }),
    {
      name: 'transaction-storage',
      partialize: (state) => ({
        lastUsedTicker: state.lastUsedTicker,
        lastUsedBroker: state.lastUsedBroker,
        lastRound: state.lastRound,
      }),
    }
  )
);
