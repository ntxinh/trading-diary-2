import { createClient } from '@supabase/supabase-js';
import type { Broker, BrokerInput } from '@/types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn('Supabase credentials not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env');
}

export const supabase = createClient(supabaseUrl || '', supabaseKey || '');

// Map database column names to TypeScript camelCase
const mapFromDb = (row: any): Broker => ({
  id: row.id,
  name: row.name,
  isActive: row.is_active,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

// Map TypeScript camelCase to database column names
const mapToDb = (broker: BrokerInput) => ({
  name: broker.name,
  is_active: broker.isActive ?? true,
});

export const brokerApi = {
  async create(broker: BrokerInput): Promise<Broker> {
    const { data, error } = await supabase
      .from('brokers')
      .insert(mapToDb(broker))
      .select()
      .single();
    
    if (error) {
      console.error('Supabase insert error:', error);
      throw new Error(`Failed to create broker: ${error.message}`);
    }
    
    return mapFromDb(data);
  },

  async list(): Promise<Broker[]> {
    const { data, error } = await supabase
      .from('brokers')
      .select('*')
      .order('name', { ascending: true });
    
    if (error) {
      console.error('Supabase query error:', error);
      throw new Error(`Failed to fetch brokers: ${error.message}`);
    }
    
    return (data || []).map(mapFromDb);
  },

  async listActive(): Promise<Broker[]> {
    const { data, error } = await supabase
      .from('brokers')
      .select('*')
      .eq('is_active', true)
      .order('name', { ascending: true });
    
    if (error) {
      console.error('Supabase query error:', error);
      throw new Error(`Failed to fetch brokers: ${error.message}`);
    }
    
    return (data || []).map(mapFromDb);
  },

  async update(id: string, broker: Partial<BrokerInput>): Promise<Broker> {
    const updateData: any = {};
    
    if (broker.name !== undefined) updateData.name = broker.name;
    if (broker.isActive !== undefined) updateData.is_active = broker.isActive;

    const { data, error } = await supabase
      .from('brokers')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
    
    if (error) {
      console.error('Supabase update error:', error);
      throw new Error(`Failed to update broker: ${error.message}`);
    }
    
    return mapFromDb(data);
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('brokers')
      .delete()
      .eq('id', id);
    
    if (error) {
      console.error('Supabase delete error:', error);
      throw new Error(`Failed to delete broker: ${error.message}`);
    }
  },

  async toggleActive(id: string, isActive: boolean): Promise<Broker> {
    return this.update(id, { isActive });
  },
};
