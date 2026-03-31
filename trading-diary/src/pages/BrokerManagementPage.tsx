import { useState } from 'react';
import { useBrokers } from '@/hooks/useBrokers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Plus, Pencil, Trash2, RefreshCw } from 'lucide-react';
import type { Broker } from '@/types';

export function BrokerManagementPage() {
  const {
    brokers,
    loading,
    fetchBrokers,
    createBroker,
    updateBroker,
    deleteBroker,
    toggleBrokerStatus,
  } = useBrokers();

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedBroker, setSelectedBroker] = useState<Broker | null>(null);
  const [newBrokerName, setNewBrokerName] = useState('');
  const [editBrokerName, setEditBrokerName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAdd = async () => {
    if (!newBrokerName.trim()) return;
    
    setIsSubmitting(true);
    try {
      await createBroker({ name: newBrokerName.trim() });
      setNewBrokerName('');
      setIsAddDialogOpen(false);
    } catch (error) {
      console.error('Failed to add broker:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!selectedBroker || !editBrokerName.trim()) return;
    
    setIsSubmitting(true);
    try {
      await updateBroker(selectedBroker.id, { name: editBrokerName.trim() });
      setEditBrokerName('');
      setSelectedBroker(null);
      setIsEditDialogOpen(false);
    } catch (error) {
      console.error('Failed to update broker:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedBroker) return;
    
    setIsSubmitting(true);
    try {
      await deleteBroker(selectedBroker.id, selectedBroker.name);
      setSelectedBroker(null);
      setIsDeleteDialogOpen(false);
    } catch (error) {
      console.error('Failed to delete broker:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (broker: Broker) => {
    try {
      await toggleBrokerStatus(broker.id, !broker.isActive);
    } catch (error) {
      console.error('Failed to toggle broker:', error);
    }
  };

  const openEditDialog = (broker: Broker) => {
    setSelectedBroker(broker);
    setEditBrokerName(broker.name);
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (broker: Broker) => {
    setSelectedBroker(broker);
    setIsDeleteDialogOpen(true);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Broker Management</h1>
          <p className="text-sm text-muted-foreground">
            Manage your trading brokers. Inactive brokers won't appear in transaction forms.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchBrokers} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Broker
          </Button>
        </div>
      </div>

      {/* Brokers List */}
      <Card>
        <CardHeader>
          <CardTitle>All Brokers</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && brokers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">Loading brokers...</div>
          ) : brokers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No brokers found. Add your first broker!
            </div>
          ) : (
            <div className="space-y-2">
              {brokers.map((broker) => (
                <div
                  key={broker.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-3 h-3 rounded-full ${broker.isActive ? 'bg-green-500' : 'bg-gray-400'}`} />
                    <div>
                      <span className="font-medium">{broker.name}</span>
                      <span className="text-sm text-muted-foreground ml-2">
                        {broker.isActive ? '(Active)' : '(Inactive)'}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 mr-4">
                      <Switch
                        checked={broker.isActive}
                        onCheckedChange={() => handleToggleActive(broker)}
                      />
                      <span className="text-sm text-muted-foreground hidden sm:inline">
                        {broker.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditDialog(broker)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => openDeleteDialog(broker)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-green-600">
              {brokers.filter(b => b.isActive).length}
            </div>
            <div className="text-sm text-muted-foreground">Active Brokers</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{brokers.length}</div>
            <div className="text-sm text-muted-foreground">Total Brokers</div>
          </CardContent>
        </Card>
      </div>

      {/* Add Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Broker</DialogTitle>
            <DialogDescription>
              Enter the name of the new broker. The broker will be active by default.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="brokerName">Broker Name</Label>
              <Input
                id="brokerName"
                placeholder="e.g., Coinbase, Kraken, etc."
                value={newBrokerName}
                onChange={(e) => setNewBrokerName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAdd();
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAdd} disabled={!newBrokerName.trim() || isSubmitting}>
              {isSubmitting ? 'Adding...' : 'Add Broker'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Broker</DialogTitle>
            <DialogDescription>
              Update the broker name.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="editBrokerName">Broker Name</Label>
              <Input
                id="editBrokerName"
                value={editBrokerName}
                onChange={(e) => setEditBrokerName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleEdit();
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEdit} disabled={!editBrokerName.trim() || isSubmitting}>
              {isSubmitting ? 'Updating...' : 'Update Broker'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Broker</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{selectedBroker?.name}</strong>? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isSubmitting}>
              {isSubmitting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
