import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Transaction } from '@/types';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { Pencil, Trash2 } from 'lucide-react';

interface TransactionCardProps {
  transaction: Transaction;
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (transaction: Transaction) => void;
}

export function TransactionCard({ transaction, onEdit, onDelete }: TransactionCardProps) {
  const isBuy = transaction.type === 'Buy';
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className={`bg-card border rounded-lg p-4 space-y-3 ${isBuy ? 'transaction-card buy' : 'transaction-card sell'}`}>
      {/* Header: Ticker + Type + Total */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-lg">{transaction.ticker}</h3>
          <Badge
            className={isBuy ? 'type-badge-buy' : 'type-badge-sell'}
          >
            {transaction.type}
          </Badge>
        </div>
        <span className="font-mono font-semibold">
          {formatCurrency(transaction.totalValue)}
        </span>
      </div>

      {/* Meta info */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span>{transaction.broker}</span>
        <span>•</span>
        <span>Round {transaction.round}</span>
      </div>

      {/* Details */}
      <div className="text-sm space-y-1">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Units:</span>
          <span className="font-mono">{formatNumber(transaction.transactedUnits)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Price/Unit:</span>
          <span className="font-mono">{formatCurrency(transaction.transactedPrice)}</span>
        </div>
      </div>

      {/* Date and Actions */}
      <div className="flex items-center justify-between pt-2 border-t border-border">
        <span className="text-xs text-muted-foreground">
          {formatDate(transaction.date)}
        </span>
        
        {/* Edit/Delete Buttons */}
        <div className="flex gap-1">
          {onEdit && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => onEdit(transaction)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={() => onDelete(transaction)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
