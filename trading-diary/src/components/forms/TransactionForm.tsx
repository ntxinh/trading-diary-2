import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTransactionStore } from '@/stores/transactionStore';
import { useBrokers } from '@/hooks/useBrokers';
import type { TransactionInput, Transaction } from '@/types';

const formSchema = z.object({
  broker: z.string().min(1, 'Broker is required'),
  date: z.string().min(1, 'Date is required'),
  type: z.enum(['Buy', 'Sell']),
  ticker: z.string().min(1, 'Ticker is required').toUpperCase(),
  transactedUnits: z.number().positive('Must be positive'),
  transactedPrice: z.number().positive('Must be positive'),
  round: z.number().int().min(1),
});

type FormData = z.infer<typeof formSchema>;

interface TransactionFormProps {
  onSubmit: (data: TransactionInput) => Promise<void>;
  isSubmitting?: boolean;
  initialData?: Transaction;
  submitLabel?: string;
}

export function TransactionForm({ 
  onSubmit, 
  isSubmitting = false, 
  initialData,
  submitLabel = 'Save Transaction'
}: TransactionFormProps) {
  const { lastUsedBroker, lastUsedTicker, lastRound, updateLastUsed } = useTransactionStore();
  const { activeBrokers, loading: brokersLoading } = useBrokers();

  const getDefaultValues = (): FormData => {
    if (initialData) {
      return {
        broker: initialData.broker,
        date: initialData.date.split('T')[0],
        type: initialData.type,
        ticker: initialData.ticker,
        transactedUnits: initialData.transactedUnits,
        transactedPrice: initialData.transactedPrice,
        round: initialData.round,
      };
    }
    
    // Use first active broker as default if available, otherwise use stored lastUsedBroker
    const defaultBroker = activeBrokers.length > 0 
      ? activeBrokers[0].name 
      : (lastUsedBroker || '');
    
    return {
      broker: defaultBroker,
      date: new Date().toISOString().split('T')[0],
      type: 'Buy',
      ticker: lastUsedTicker || '',
      transactedUnits: 0,
      transactedPrice: 0,
      round: lastRound || 1,
    };
  };

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  const watchBroker = watch('broker');
  const watchTicker = watch('ticker');
  const watchType = watch('type');
  const watchRound = watch('round');

  // Update last used values when they change (only for new transactions)
  useEffect(() => {
    if (!initialData && (watchBroker || watchTicker || watchRound)) {
      updateLastUsed(watchBroker || '', watchTicker || '', watchRound || 1);
    }
  }, [watchBroker, watchTicker, watchRound, updateLastUsed, initialData]);

  // Update form when activeBrokers change (only if no broker is selected)
  useEffect(() => {
    if (!watchBroker && activeBrokers.length > 0 && !initialData) {
      setValue('broker', activeBrokers[0].name);
    }
  }, [activeBrokers, watchBroker, setValue, initialData]);

  const handleFormSubmit = async (data: FormData) => {
    await onSubmit(data);
    
    // Only reset form for new transactions, not edits
    if (!initialData) {
      const defaultBroker = activeBrokers.length > 0 ? activeBrokers[0].name : '';
      reset({
        broker: data.broker || defaultBroker,
        date: new Date().toISOString().split('T')[0],
        type: data.type,
        ticker: data.ticker,
        transactedUnits: 0,
        transactedPrice: 0,
        round: data.round,
      });
    }
  };

  const formContent = (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      {/* Broker Select */}
      <div className="space-y-2">
        <Label htmlFor="broker">Broker</Label>
        <Select
          value={watchBroker}
          onValueChange={(value) => setValue('broker', value)}
          disabled={brokersLoading}
        >
          <SelectTrigger id="broker">
            <SelectValue placeholder={brokersLoading ? "Loading brokers..." : "Select broker"} />
          </SelectTrigger>
          <SelectContent>
            {activeBrokers.length === 0 ? (
              <SelectItem value="" disabled>
                No active brokers available. Please add brokers first.
              </SelectItem>
            ) : (
              activeBrokers.map((broker) => (
                <SelectItem key={broker.id} value={broker.name}>
                  {broker.name}
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
        {errors.broker && (
          <p className="text-sm text-destructive">{errors.broker.message}</p>
        )}
        {activeBrokers.length === 0 && !brokersLoading && (
          <p className="text-sm text-muted-foreground">
            No active brokers found. Go to the Brokers page to add one.
          </p>
        )}
      </div>

      {/* Date */}
      <div className="space-y-2">
        <Label htmlFor="date">Date</Label>
        <Input
          id="date"
          type="date"
          {...register('date')}
        />
        {errors.date && (
          <p className="text-sm text-destructive">{errors.date.message}</p>
        )}
      </div>

      {/* Type Toggle */}
      <div className="space-y-2">
        <Label>Type</Label>
        <div className="flex gap-2">
          {(['Buy', 'Sell'] as const).map((type) => (
            <Button
              key={type}
              type="button"
              variant={watchType === type ? 'default' : 'outline'}
              onClick={() => setValue('type', type)}
              className={`flex-1 font-semibold transition-all duration-200 ${
                watchType === type
                  ? type === 'Buy'
                    ? 'bg-green-600 hover:bg-green-700 text-white border-green-600'
                    : 'bg-red-600 hover:bg-red-700 text-white border-red-600'
                  : type === 'Buy'
                    ? 'border-green-600 text-green-600 hover:bg-green-600/10 hover:text-green-600'
                    : 'border-red-600 text-red-600 hover:bg-red-600/10 hover:text-red-600'
              }`}
            >
              {type}
            </Button>
          ))}
        </div>
      </div>

      {/* Ticker */}
      <div className="space-y-2">
        <Label htmlFor="ticker">Ticker</Label>
        <Input
          id="ticker"
          {...register('ticker')}
          placeholder="e.g., BTC"
          className="uppercase"
        />
        {errors.ticker && (
          <p className="text-sm text-destructive">{errors.ticker.message}</p>
        )}
      </div>

      {/* Transacted Units */}
      <div className="space-y-2">
        <Label htmlFor="transactedUnits">Units</Label>
        <Input
          id="transactedUnits"
          type="number"
          step="0.00000001"
          placeholder="0.001"
          {...register('transactedUnits', { valueAsNumber: true })}
        />
        {errors.transactedUnits && (
          <p className="text-sm text-destructive">{errors.transactedUnits.message}</p>
        )}
      </div>

      {/* Price per Unit */}
      <div className="space-y-2">
        <Label htmlFor="transactedPrice">Price per Unit</Label>
        <Input
          id="transactedPrice"
          type="number"
          step="0.01"
          placeholder="100000"
          {...register('transactedPrice', { valueAsNumber: true })}
        />
        {errors.transactedPrice && (
          <p className="text-sm text-destructive">{errors.transactedPrice.message}</p>
        )}
      </div>

      {/* Round */}
      <div className="space-y-2">
        <Label htmlFor="round">Round</Label>
        <Input
          id="round"
          type="number"
          min="1"
          {...register('round', { valueAsNumber: true })}
        />
        {errors.round && (
          <p className="text-sm text-destructive">{errors.round.message}</p>
        )}
        <p className="text-xs text-muted-foreground">
          Round increases after selling all quantity of a ticker
        </p>
      </div>

      <Button
        type="submit"
        disabled={isSubmitting || activeBrokers.length === 0}
        className="w-full"
      >
        {isSubmitting ? 'Saving...' : submitLabel}
      </Button>
    </form>
  );

  return formContent;
}
