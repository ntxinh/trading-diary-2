import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TRANSACTION_TYPES } from '@/lib/constants';
import { useBrokers } from '@/hooks/useBrokers';
import type { TransactionFilters as FilterType } from '@/types';
import { X } from 'lucide-react';

interface TransactionFiltersProps {
  filters: FilterType;
  onFilterChange: (filters: FilterType) => void;
  onClearFilters: () => void;
}

export function TransactionFilters({
  filters,
  onFilterChange,
  onClearFilters,
}: TransactionFiltersProps) {
  const { activeBrokers, loading: brokersLoading } = useBrokers();
  
  const hasActiveFilters = Object.values(filters).some(
    (value) => value !== undefined && value !== ''
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-2">
        {/* Ticker Filter */}
        <Input
          placeholder="Filter by ticker..."
          value={filters.ticker || ''}
          onChange={(e) =>
            onFilterChange({ ...filters, ticker: e.target.value || undefined })
          }
          className="sm:w-40"
        />

        {/* Broker Filter */}
        <Select
          value={filters.broker || 'all'}
          onValueChange={(value) =>
            onFilterChange({
              ...filters,
              broker: value === 'all' ? undefined : value,
            })
          }
          disabled={brokersLoading}
        >
          <SelectTrigger className="sm:w-40">
            <SelectValue placeholder={brokersLoading ? "Loading..." : "All Brokers"} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Brokers</SelectItem>
            {activeBrokers.map((broker) => (
              <SelectItem key={broker.id} value={broker.name}>
                {broker.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Type Filter */}
        <Select
          value={filters.type || 'all'}
          onValueChange={(value) =>
            onFilterChange({
              ...filters,
              type: value === 'all' ? undefined : (value as 'Buy' | 'Sell'),
            })
          }
        >
          <SelectTrigger className="sm:w-32">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {TRANSACTION_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Round Filter */}
        <Input
          type="number"
          min="1"
          placeholder="Round"
          value={filters.round || ''}
          onChange={(e) =>
            onFilterChange({
              ...filters,
              round: e.target.value ? parseInt(e.target.value) : undefined,
            })
          }
          className="sm:w-24"
        />

        {/* Clear Filters */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onClearFilters}
            className="shrink-0"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Date Range */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex items-center gap-2 flex-1">
          <span className="text-sm text-muted-foreground whitespace-nowrap">From:</span>
          <Input
            type="date"
            value={filters.dateFrom || ''}
            onChange={(e) =>
              onFilterChange({
                ...filters,
                dateFrom: e.target.value || undefined,
              })
            }
          />
        </div>
        <div className="flex items-center gap-2 flex-1">
          <span className="text-sm text-muted-foreground whitespace-nowrap">To:</span>
          <Input
            type="date"
            value={filters.dateTo || ''}
            onChange={(e) =>
              onFilterChange({
                ...filters,
                dateTo: e.target.value || undefined,
              })
            }
          />
        </div>
      </div>
    </div>
  );
}
