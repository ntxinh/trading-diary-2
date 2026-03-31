import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Broker } from '@/types';

interface BrokerState {
  // Data
  brokers: Broker[];
  activeBrokers: Broker[];
  loading: boolean;
  error: string | null;
  
  // Actions
  setBrokers: (brokers: Broker[]) => void;
  setActiveBrokers: (brokers: Broker[]) => void;
  addBroker: (broker: Broker) => void;
  updateBroker: (id: string, broker: Partial<Broker>) => void;
  deleteBroker: (id: string) => void;
  toggleBrokerActive: (id: string, isActive: boolean) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useBrokerStore = create<BrokerState>()(
  persist(
    (set) => ({
      brokers: [],
      activeBrokers: [],
      loading: false,
      error: null,
      
      setBrokers: (brokers) => set({ brokers }),
      setActiveBrokers: (brokers) => set({ activeBrokers: brokers }),
      addBroker: (broker) => set((state) => ({
        brokers: [...state.brokers, broker].sort((a, b) => a.name.localeCompare(b.name)),
        activeBrokers: broker.isActive 
          ? [...state.activeBrokers, broker].sort((a, b) => a.name.localeCompare(b.name))
          : state.activeBrokers,
      })),
      updateBroker: (id, broker) => set((state) => {
        const updatedBrokers = state.brokers.map((b) =>
          b.id === id ? { ...b, ...broker } : b
        );
        const updatedActiveBrokers = updatedBrokers.filter(b => b.isActive);
        
        return {
          brokers: updatedBrokers,
          activeBrokers: updatedActiveBrokers,
        };
      }),
      deleteBroker: (id) => set((state) => ({
        brokers: state.brokers.filter((b) => b.id !== id),
        activeBrokers: state.activeBrokers.filter((b) => b.id !== id),
      })),
      toggleBrokerActive: (id, isActive) => set((state) => {
        const broker = state.brokers.find(b => b.id === id);
        if (!broker) return state;
        
        const updatedBroker = { ...broker, isActive };
        const updatedBrokers = state.brokers.map((b) =>
          b.id === id ? updatedBroker : b
        );
        
        let updatedActiveBrokers;
        if (isActive) {
          // Add to active if not already there
          updatedActiveBrokers = state.activeBrokers.some(b => b.id === id)
            ? state.activeBrokers.map(b => b.id === id ? updatedBroker : b)
            : [...state.activeBrokers, updatedBroker].sort((a, b) => a.name.localeCompare(b.name));
        } else {
          // Remove from active
          updatedActiveBrokers = state.activeBrokers.filter(b => b.id !== id);
        }
        
        return {
          brokers: updatedBrokers,
          activeBrokers: updatedActiveBrokers,
        };
      }),
      setLoading: (loading) => set({ loading }),
      setError: (error) => set({ error }),
    }),
    {
      name: 'broker-storage',
      partialize: (state) => ({
        brokers: state.brokers,
        activeBrokers: state.activeBrokers,
      }),
    }
  )
);
