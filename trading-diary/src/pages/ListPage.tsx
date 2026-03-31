import { useState } from 'react';
import { useTransactions } from '@/hooks/useTransactions';
import { TransactionCard } from '@/components/transactions/TransactionCard';
import { TransactionFilters } from '@/components/transactions/TransactionFilters';
import { Pagination } from '@/components/transactions/Pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RefreshCw, ArrowUpDown, Search } from 'lucide-react';
import { SORT_FIELDS } from '@/lib/constants';
import type { SortField, Transaction } from '@/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { TransactionForm } from '@/components/forms/TransactionForm';
import type { TransactionInput } from '@/types';

export function ListPage() {
  const {
    transactions,
    filters,
    pagination,
    loading,
    error,
    total,
    fetchTransactions,
    updateFilters,
    goToPage,
    changePageSize,
    changeSort,
    clearFilters,
    updateTransaction,
    deleteTransaction,
  } = useTransactions();

  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | null>(null);
  const [isEditSubmitting, setIsEditSubmitting] = useState(false);
  const [isDeleteSubmitting, setIsDeleteSubmitting] = useState(false);

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const searchValue = formData.get('search') as string;
    updateFilters({ ...filters, ticker: searchValue || undefined });
  };

  const handleSort = (field: SortField) => {
    changeSort(field);
  };

  const handleEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction);
  };

  const handleDelete = (transaction: Transaction) => {
    setDeletingTransaction(transaction);
  };

  const handleEditSubmit = async (data: TransactionInput) => {
    if (!editingTransaction) return;
    
    setIsEditSubmitting(true);
    try {
      await updateTransaction(editingTransaction.id, data);
      setEditingTransaction(null);
    } catch (error) {
      console.error('Failed to update:', error);
    } finally {
      setIsEditSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingTransaction) return;
    
    setIsDeleteSubmitting(true);
    try {
      await deleteTransaction(deletingTransaction.id);
      setDeletingTransaction(null);
    } catch (error) {
      console.error('Failed to delete:', error);
    } finally {
      setIsDeleteSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Transactions</h1>
          <p className="text-sm text-muted-foreground">
            View and filter your trading history
          </p>
        </div>
        <Button
          variant="outline"
          onClick={fetchTransactions}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <Input
          name="search"
          placeholder="Search by ticker..."
          defaultValue={filters.ticker}
          className="flex-1"
        />
        <Button type="submit" variant="secondary">
          <Search className="h-4 w-4 mr-2" />
          Search
        </Button>
      </form>

      {/* Filters */}
      <TransactionFilters
        filters={filters}
        onFilterChange={updateFilters}
        onClearFilters={clearFilters}
      />

      {/* Sort Controls */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        <span className="text-sm text-muted-foreground whitespace-nowrap py-2">
          Sort by:
        </span>
        {SORT_FIELDS.map((field) => (
          <Button
            key={field.value}
            variant={pagination.sortBy === field.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleSort(field.value as SortField)}
            className="whitespace-nowrap"
          >
            {field.label}
            {pagination.sortBy === field.value && (
              <ArrowUpDown className="ml-2 h-3 w-3" />
            )}
          </Button>
        ))}
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 border border-destructive rounded-lg bg-destructive/10 text-destructive">
          {error}
        </div>
      )}

      {/* Transaction List */}
      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No transactions found. Add your first transaction!
          </div>
        ) : (
          transactions.map((transaction) => (
            <TransactionCard 
              key={transaction.id} 
              transaction={transaction}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))
        )}
      </div>

      {/* Pagination */}
      {total > 0 && (
        <Pagination
          currentPage={pagination.page}
          totalPages={Math.ceil(total / pagination.limit)}
          pageSize={pagination.limit}
          totalItems={total}
          onPageChange={goToPage}
          onPageSizeChange={changePageSize}
        />
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editingTransaction} onOpenChange={() => setEditingTransaction(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Transaction</DialogTitle>
            <DialogDescription>
              Update the transaction details below.
            </DialogDescription>
          </DialogHeader>
          {editingTransaction && (
            <TransactionForm
              initialData={editingTransaction}
              onSubmit={handleEditSubmit}
              isSubmitting={isEditSubmitting}
              submitLabel="Update Transaction"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deletingTransaction} onOpenChange={() => setDeletingTransaction(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Transaction</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this transaction? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {deletingTransaction && (
            <div className="py-4">
              <div className={`bg-card border rounded-lg p-3 ${deletingTransaction.type === 'Buy' ? 'transaction-card buy' : 'transaction-card sell'}`}>
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{deletingTransaction.ticker}</span>
                  <span className="text-sm">{deletingTransaction.type}</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  {deletingTransaction.broker} • {deletingTransaction.date}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingTransaction(null)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteConfirm}
              disabled={isDeleteSubmitting}
            >
              {isDeleteSubmitting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
