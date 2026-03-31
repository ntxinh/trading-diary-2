import { useCallback, useEffect } from 'react';
import { useBrokerStore } from '@/stores/brokerStore';
import { brokerApi } from '@/lib/brokers';
import type { BrokerInput } from '@/types';
import { toast } from 'sonner';

export function useBrokers() {
  const {
    brokers,
    activeBrokers,
    loading,
    error,
    setBrokers,
    setActiveBrokers,
    addBroker,
    updateBroker,
    deleteBroker,
    toggleBrokerActive,
    setLoading,
    setError,
  } = useBrokerStore();

  const fetchBrokers = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const [allBrokers, activeOnly] = await Promise.all([
        brokerApi.list(),
        brokerApi.listActive(),
      ]);
      setBrokers(allBrokers);
      setActiveBrokers(activeOnly);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch brokers';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [setBrokers, setActiveBrokers, setLoading, setError]);

  const createBroker = useCallback(async (data: BrokerInput) => {
    try {
      const broker = await brokerApi.create(data);
      addBroker(broker);
      toast.success(`Broker "${broker.name}" created successfully!`);
      return broker;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create broker';
      toast.error(message);
      throw err;
    }
  }, [addBroker]);

  const updateBrokerById = useCallback(async (id: string, data: Partial<BrokerInput>) => {
    try {
      const broker = await brokerApi.update(id, data);
      updateBroker(id, broker);
      toast.success(`Broker "${broker.name}" updated successfully!`);
      return broker;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update broker';
      toast.error(message);
      throw err;
    }
  }, [updateBroker]);

  const deleteBrokerById = useCallback(async (id: string, name: string) => {
    try {
      await brokerApi.delete(id);
      deleteBroker(id);
      toast.success(`Broker "${name}" deleted successfully!`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete broker';
      toast.error(message);
      throw err;
    }
  }, [deleteBroker]);

  const toggleBrokerStatus = useCallback(async (id: string, isActive: boolean) => {
    try {
      const broker = await brokerApi.toggleActive(id, isActive);
      toggleBrokerActive(id, isActive);
      toast.success(`Broker "${broker.name}" ${isActive ? 'activated' : 'deactivated'}!`);
      return broker;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to toggle broker status';
      toast.error(message);
      throw err;
    }
  }, [toggleBrokerActive]);

  // Auto-fetch on mount
  useEffect(() => {
    if (brokers.length === 0) {
      fetchBrokers();
    }
  }, [fetchBrokers, brokers.length]);

  return {
    brokers,
    activeBrokers,
    loading,
    error,
    fetchBrokers,
    createBroker,
    updateBroker: updateBrokerById,
    deleteBroker: deleteBrokerById,
    toggleBrokerStatus,
  };
}
