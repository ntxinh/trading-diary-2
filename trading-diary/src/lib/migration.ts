import type { MigrationData, MigrationLog, TransactionInput } from '@/types';

export function parseCSV(csvText: string): MigrationData[] {
  const lines = csvText.trim().split('\n');
  const data: MigrationData[] = [];
  
  // Skip header row
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const columns = line.split(',');
    
    // Expected format: Broker,Date,Type,Ticker,Transacted Units,Transacted Price,,,,,Round
    if (columns.length < 11) continue;
    
    try {
      const broker = columns[0]?.trim();
      const date = columns[1]?.trim();
      const type = columns[2]?.trim() as 'Buy' | 'Sell';
      const ticker = columns[3]?.trim();
      const transactedUnits = parseFloat(columns[4]?.trim());
      const transactedPrice = parseFloat(columns[5]?.trim());
      const round = parseInt(columns[10]?.trim());
      
      if (broker && date && type && ticker && !isNaN(transactedUnits) && !isNaN(transactedPrice)) {
        data.push({
          broker,
          date,
          type,
          ticker,
          transactedUnits,
          transactedPrice,
          round: isNaN(round) ? 1 : round,
          rowNumber: i + 1,
        });
      }
    } catch (error) {
      console.error(`Error parsing row ${i + 1}:`, error);
    }
  }
  
  return data;
}

export function validateMigrationData(data: MigrationData): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (!data.broker) errors.push('Broker is required');
  if (!data.date) errors.push('Date is required');
  if (!data.type || !['Buy', 'Sell'].includes(data.type)) errors.push('Type must be Buy or Sell');
  if (!data.ticker) errors.push('Ticker is required');
  if (isNaN(data.transactedUnits) || data.transactedUnits <= 0) errors.push('Units must be a positive number');
  if (isNaN(data.transactedPrice) /*|| data.transactedPrice <= 0*/) errors.push('Price must be a number');
  if (isNaN(data.round) || data.round < 1) errors.push('Round must be at least 1');
  
  return { valid: errors.length === 0, errors };
}

export function convertToTransactionInput(data: MigrationData): TransactionInput {
  return {
    broker: data.broker as 'Binance' | 'OKX' | 'Bybit' | 'Ascendex' | 'Other',
    date: data.date,
    type: data.type,
    ticker: data.ticker.toUpperCase(),
    transactedUnits: data.transactedUnits,
    transactedPrice: data.transactedPrice,
    round: data.round,
  };
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function createLogEntry(
  rowNumber: number,
  status: MigrationLog['status'],
  message: string,
  error?: string,
  data?: Partial<MigrationData>
): MigrationLog {
  return {
    id: generateId(),
    timestamp: new Date(),
    rowNumber,
    status,
    message,
    error,
    data,
  };
}

export function exportFailedRowsToCSV(failedRows: MigrationData[]): string {
  const headers = ['Broker', 'Date', 'Type', 'Ticker', 'Transacted Units', 'Transacted Price', '', '', '', '', 'Round'];
  const lines = [headers.join(',')];
  
  failedRows.forEach(row => {
    const line = [
      row.broker,
      row.date,
      row.type,
      row.ticker,
      row.transactedUnits,
      row.transactedPrice,
      '', '', '', '',
      row.round,
    ].join(',');
    lines.push(line);
  });
  
  return lines.join('\n');
}
