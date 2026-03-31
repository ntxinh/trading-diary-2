import { useCallback, useEffect } from 'react';
import { useTransactionStore } from '@/stores/transactionStore';
import { transactionApi } from '@/lib/supabase';
import type { TransactionInput, TransactionFilters, PaginationParams } from '@/types';
import { toast } from 'sonner';

export function useTransactions() {
  const {
    transactions,
    filters,
    pagination,
    loading,
    error,
    total,
    setTransactions,
    setFilters,
    setPagination,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    setLoading,
    setError,
    setTotal,
    resetFilters,
  } = useTransactionStore();

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await transactionApi.list(filters, pagination);
      setTransactions(result.data);
      setTotal(result.total);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch transactions';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [filters, pagination, setTransactions, setTotal, setLoading, setError]);

  const createTransaction = useCallback(async (data: TransactionInput) => {
    try {
      const transaction = await transactionApi.create(data);
      addTransaction(transaction);
      toast.success('Transaction saved successfully!');
      return transaction;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save transaction';
      toast.error(message);
      throw err;
    }
  }, [addTransaction]);

  const updateTransactionById = useCallback(async (id: string, data: Partial<TransactionInput>) => {
    try {
      const transaction = await transactionApi.update(id, data);
      updateTransaction(id, transaction);
      toast.success('Transaction updated successfully!');
      return transaction;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update transaction';
      toast.error(message);
      throw err;
    }
  }, [updateTransaction]);

  const deleteTransactionById = useCallback(async (id: string) => {
    try {
      await transactionApi.delete(id);
      deleteTransaction(id);
      toast.success('Transaction deleted successfully!', {
        action: {
          label: 'Undo',
          onClick: () => {
            // Note: Undo would require storing the deleted transaction
            // For now, just show a message that undo is not implemented
            toast.info('Undo not available yet');
          },
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete transaction';
      toast.error(message);
      throw err;
    }
  }, [deleteTransaction]);

  const updateFilters = useCallback((newFilters: TransactionFilters) => {
    setFilters(newFilters);
  }, [setFilters]);

  const updatePagination = useCallback((newPagination: Partial<PaginationParams>) => {
    setPagination(newPagination);
  }, [setPagination]);

  const goToPage = useCallback((page: number) => {
    setPagination({ page });
  }, [setPagination]);

  const changePageSize = useCallback((limit: number) => {
    setPagination({ limit, page: 1 });
  }, [setPagination]);

  const changeSort = useCallback((sortBy: PaginationParams['sortBy'], sortOrder?: PaginationParams['sortOrder']) => {
    const newSortOrder = sortOrder || (pagination.sortBy === sortBy && pagination.sortOrder === 'asc' ? 'desc' : 'asc');
    setPagination({ sortBy, sortOrder: newSortOrder });
  }, [pagination.sortBy, pagination.sortOrder, setPagination]);

  const clearFilters = useCallback(() => {
    resetFilters();
  }, [resetFilters]);

  // Auto-fetch when filters or pagination change
  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  return {
    transactions,
    filters,
    pagination,
    loading,
    error,
    total,
    fetchTransactions,
    createTransaction,
    updateTransaction: updateTransactionById,
    deleteTransaction: deleteTransactionById,
    updateFilters,
    updatePagination,
    goToPage,
    changePageSize,
    changeSort,
    clearFilters,
  };
}
