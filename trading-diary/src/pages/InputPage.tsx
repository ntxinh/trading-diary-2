import { useState } from 'react';
import { TransactionForm } from '@/components/forms/TransactionForm';
import { useTransactions } from '@/hooks/useTransactions';
import { googleSheetsApi } from '@/lib/googleSheets';
import type { TransactionInput } from '@/types';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function InputPage() {
  const { createTransaction } = useTransactions();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (data: TransactionInput) => {
    setIsSubmitting(true);
    try {
      // 1. Save to Supabase
      await createTransaction(data);
      
      // 2. Sync to Google Sheets (non-blocking)
      const sheetsResult = await googleSheetsApi.appendTransaction(data);
      
      if (!sheetsResult.success) {
        console.warn('Google Sheets sync warning:', sheetsResult.error);
        toast.warning('Saved locally but Google Sheets sync failed');
      } else {
        toast.success('Transaction saved to Google Sheets!');
      }
    } catch (error) {
      console.error('Submit error:', error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Add Transaction</h1>
        <p className="text-muted-foreground">
          Quickly add a new trading transaction
        </p>
      </div>

      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle>Add Transaction</CardTitle>
        </CardHeader>
        <CardContent>
          <TransactionForm onSubmit={handleSubmit} isSubmitting={isSubmitting} />
        </CardContent>
      </Card>

      {/* Instructions for setup */}
      <div className="mt-8 p-4 bg-muted rounded-lg text-sm text-muted-foreground">
        <h3 className="font-semibold text-foreground mb-2">Setup Required:</h3>
        <ol className="list-decimal list-inside space-y-1">
          <li>Create a Supabase project and run the SQL schema from PLAN.md</li>
          <li>Set up Google Apps Script for Sheets integration (code in googleSheets.ts)</li>
          <li>Copy .env.example to .env and fill in your credentials</li>
        </ol>
      </div>
    </div>
  );
}
