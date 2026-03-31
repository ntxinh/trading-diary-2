import { createClient } from '@supabase/supabase-js';
import type { Transaction, TransactionFilters, PaginationParams, PaginatedResult, TransactionInput } from '@/types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn('Supabase credentials not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env');
}

export const supabase = createClient(supabaseUrl || '', supabaseKey || '');

// Map database column names to TypeScript camelCase
const mapFromDb = (row: any): Transaction => ({
  id: row.id,
  broker: row.broker,
  date: row.date,
  type: row.type,
  ticker: row.ticker,
  transactedUnits: row.transacted_units,
  transactedPrice: row.transacted_price,
  round: row.round,
  totalValue: row.total_value,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

// Map TypeScript camelCase to database column names
const mapToDb = (transaction: TransactionInput) => ({
  broker: transaction.broker,
  date: transaction.date,
  type: transaction.type,
  ticker: transaction.ticker.toUpperCase(),
  transacted_units: transaction.transactedUnits,
  transacted_price: transaction.transactedPrice,
  round: transaction.round,
});

export const transactionApi = {
  async create(transaction: TransactionInput): Promise<Transaction> {
    const { data, error } = await supabase
      .from('transactions')
      .insert(mapToDb(transaction))
      .select()
      .single();
    
    if (error) {
      console.error('Supabase insert error:', error);
      throw new Error(`Failed to create transaction: ${error.message}`);
    }
    
    return mapFromDb(data);
  },

  async list(
    filters: TransactionFilters,
    pagination: PaginationParams
  ): Promise<PaginatedResult<Transaction>> {
    let query = supabase.from('transactions').select('*', { count: 'exact' });

    // Apply filters
    if (filters.broker) {
      query = query.eq('broker', filters.broker);
    }
    if (filters.type) {
      query = query.eq('type', filters.type);
    }
    if (filters.ticker) {
      query = query.ilike('ticker', `%${filters.ticker.toUpperCase()}%`);
    }
    if (filters.round) {
      query = query.eq('round', filters.round);
    }
    if (filters.dateFrom) {
      query = query.gte('date', filters.dateFrom);
    }
    if (filters.dateTo) {
      query = query.lte('date', filters.dateTo);
    }

    // Apply sorting and pagination
    const sortColumn = pagination.sortBy === 'totalValue' ? 'total_value' : pagination.sortBy;
    query = query
      .order(sortColumn, { ascending: pagination.sortOrder === 'asc' })
      .range(
        (pagination.page - 1) * pagination.limit,
        pagination.page * pagination.limit - 1
      );

    const { data, error, count } = await query;

    if (error) {
      console.error('Supabase query error:', error);
      throw new Error(`Failed to fetch transactions: ${error.message}`);
    }

    return {
      data: (data || []).map(mapFromDb),
      total: count || 0,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.ceil((count || 0) / pagination.limit),
    };
  },

  async getDistinctTickers(): Promise<string[]> {
    const { data, error } = await supabase
      .from('transactions')
      .select('ticker')
      .order('ticker');
    
    if (error) {
      console.error('Supabase query error:', error);
      throw new Error(`Failed to fetch tickers: ${error.message}`);
    }
    
    const tickers = [...new Set(data?.map(d => d.ticker) || [])];
    return tickers.sort();
  },

  async getMaxRoundByTicker(ticker: string): Promise<number> {
    const { data, error } = await supabase
      .from('transactions')
      .select('round')
      .eq('ticker', ticker.toUpperCase())
      .order('round', { ascending: false })
      .limit(1);
    
    if (error) {
      console.error('Supabase query error:', error);
      return 1;
    }
    
    return data?.[0]?.round || 1;
  },

  async getDistinctBrokers(): Promise<string[]> {
    const { data, error } = await supabase
      .from('transactions')
      .select('broker')
      .order('broker');
    
    if (error) {
      console.error('Supabase query error:', error);
      throw new Error(`Failed to fetch brokers: ${error.message}`);
    }
    
    const brokers = [...new Set(data?.map(d => d.broker) || [])];
    return brokers.sort();
  },

  async update(id: string, transaction: Partial<TransactionInput>): Promise<Transaction> {
    const updateData: any = {};
    
    if (transaction.broker !== undefined) updateData.broker = transaction.broker;
    if (transaction.date !== undefined) updateData.date = transaction.date;
    if (transaction.type !== undefined) updateData.type = transaction.type;
    if (transaction.ticker !== undefined) updateData.ticker = transaction.ticker.toUpperCase();
    if (transaction.transactedUnits !== undefined) updateData.transacted_units = transaction.transactedUnits;
    if (transaction.transactedPrice !== undefined) updateData.transacted_price = transaction.transactedPrice;
    if (transaction.round !== undefined) updateData.round = transaction.round;
    updateData.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('transactions')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
    
    if (error) {
      console.error('Supabase update error:', error);
      throw new Error(`Failed to update transaction: ${error.message}`);
    }
    
    return mapFromDb(data);
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id);
    
    if (error) {
      console.error('Supabase delete error:', error);
      throw new Error(`Failed to delete transaction: ${error.message}`);
    }
  },
};
