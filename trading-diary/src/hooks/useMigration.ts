import { useState, useCallback } from 'react';
import { transactionApi } from '@/lib/supabase';
import { parseCSV, validateMigrationData, convertToTransactionInput, createLogEntry } from '@/lib/migration';
import type { MigrationData, MigrationLog, MigrationState } from '@/types';
import { toast } from 'sonner';

export function useMigration() {
  const [state, setState] = useState<MigrationState>({
    totalRows: 0,
    processedRows: 0,
    successCount: 0,
    errorCount: 0,
    isRunning: false,
    isPaused: false,
    logs: [],
    failedRows: [],
  });

  const [parsedData, setParsedData] = useState<MigrationData[]>([]);

  const parseData = useCallback((csvText: string) => {
    const data = parseCSV(csvText);
    setParsedData(data);
    setState(prev => ({
      ...prev,
      totalRows: data.length,
      processedRows: 0,
      successCount: 0,
      errorCount: 0,
      logs: [],
      failedRows: [],
    }));
    return data;
  }, []);

  const startMigration = useCallback(async (data: MigrationData[]) => {
    setState(prev => ({
      ...prev,
      isRunning: true,
      isPaused: false,
      processedRows: 0,
      successCount: 0,
      errorCount: 0,
      logs: [],
      failedRows: [],
    }));

    const failed: MigrationData[] = [];
    const logs: MigrationLog[] = [];

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      
      // Check if paused
      if (state.isPaused) {
        break;
      }

      // Add processing log
      logs.push(createLogEntry(row.rowNumber, 'processing', `Processing ${row.ticker} ${row.type}...`));
      setState(prev => ({ ...prev, logs: [...logs] }));

      // Validate data
      const validation = validateMigrationData(row);
      if (!validation.valid) {
        logs.push(createLogEntry(
          row.rowNumber,
          'error',
          `Validation failed: ${validation.errors.join(', ')}`,
          validation.errors.join(', '),
          row
        ));
        failed.push(row);
        setState(prev => ({
          ...prev,
          logs: [...logs],
          processedRows: i + 1,
          errorCount: prev.errorCount + 1,
        }));
        continue;
      }

      try {
        // Convert and save
        const transactionInput = convertToTransactionInput(row);
        await transactionApi.create(transactionInput);
        
        logs.push(createLogEntry(
          row.rowNumber,
          'success',
          `Successfully imported ${row.ticker} ${row.type} from ${row.broker}`
        ));
        
        setState(prev => ({
          ...prev,
          logs: [...logs],
          processedRows: i + 1,
          successCount: prev.successCount + 1,
        }));
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        logs.push(createLogEntry(
          row.rowNumber,
          'error',
          `Failed to import: ${errorMessage}`,
          errorMessage,
          row
        ));
        failed.push(row);
        
        setState(prev => ({
          ...prev,
          logs: [...logs],
          processedRows: i + 1,
          errorCount: prev.errorCount + 1,
        }));
      }

      // Small delay to prevent rate limiting and allow UI updates
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    setState(prev => ({
      ...prev,
      isRunning: false,
      failedRows: failed,
      logs: [...logs, createLogEntry(0, 'success', `Migration complete! ${logs.filter(l => l.status === 'success').length} succeeded, ${logs.filter(l => l.status === 'error').length} failed.`)],
    }));

    toast.success(`Migration complete! ${logs.filter(l => l.status === 'success').length} imported successfully`);
  }, [state.isPaused]);

  const pauseMigration = useCallback(() => {
    setState(prev => ({ ...prev, isPaused: true }));
  }, []);

  const resumeMigration = useCallback(() => {
    setState(prev => ({ ...prev, isPaused: false }));
  }, []);

  const resetMigration = useCallback(() => {
    setState({
      totalRows: 0,
      processedRows: 0,
      successCount: 0,
      errorCount: 0,
      isRunning: false,
      isPaused: false,
      logs: [],
      failedRows: [],
    });
    setParsedData([]);
  }, []);

  const retryFailed = useCallback(async () => {
    if (state.failedRows.length === 0) {
      toast.info('No failed rows to retry');
      return;
    }
    
    await startMigration(state.failedRows);
  }, [state.failedRows, startMigration]);

  return {
    ...state,
    parsedData,
    parseData,
    startMigration,
    pauseMigration,
    resumeMigration,
    resetMigration,
    retryFailed,
    progress: state.totalRows > 0 ? (state.processedRows / state.totalRows) * 100 : 0,
  };
}
