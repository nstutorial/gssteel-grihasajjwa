import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface AddPurchaseBillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accountId: string;
  accountName: string;
  currentBalance: number;
  onPurchaseAdded: () => void;
}

export function AddPurchaseBillDialog({
  open,
  onOpenChange,
  accountId,
  accountName,
  currentBalance,
  onPurchaseAdded
}: AddPurchaseBillDialogProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    bill_number: '',
    party_name: '',
    amount: '',
    purchase_date: new Date().toISOString().split('T')[0],
    description: ''
  });

  useEffect(() => {
    if (open) {
      setFormData({
        bill_number: '',
        party_name: '',
        amount: '',
        purchase_date: new Date().toISOString().split('T')[0],
        description: ''
      });
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const amount = parseFloat(formData.amount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (amount > currentBalance) {
      toast.error(`Insufficient balance. Available: ₹${currentBalance.toFixed(2)}`);
      return;
    }

    setLoading(true);
    try {
      const details = [
        `Purchase Bill${formData.bill_number ? ` #${formData.bill_number}` : ''}`,
        formData.party_name ? `Party: ${formData.party_name}` : null,
        formData.description || null
      ].filter(Boolean).join(' | ');

      const { error } = await supabase
        .from('firm_transactions')
        .insert({
          firm_account_id: accountId,
          transaction_type: 'expense',
          transaction_sub_type: 'purchase_bill',
          amount,
          description: details,
          transaction_date: formData.purchase_date
        });

      if (error) throw error;

      toast.success('Purchase bill recorded successfully');
      onPurchaseAdded();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error recording purchase bill:', error);
      toast.error('Failed to record purchase bill');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Purchase Bill Entry - {accountName}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-md bg-muted p-3 text-sm">
            <span className="font-medium">Available Balance:</span> ₹{currentBalance.toFixed(2)}
          </div>

          <div className="space-y-2">
            <Label htmlFor="bill_number">Bill Number</Label>
            <Input
              id="bill_number"
              value={formData.bill_number}
              onChange={(e) => setFormData({ ...formData, bill_number: e.target.value })}
              placeholder="e.g. PB-001"
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="party_name">Supplier / Party Name *</Label>
            <Input
              id="party_name"
              value={formData.party_name}
              onChange={(e) => setFormData({ ...formData, party_name: e.target.value })}
              placeholder="Who did you purchase from?"
              required
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Amount (₹) *</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0.01"
              max={currentBalance}
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              required
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="purchase_date">Purchase Date *</Label>
            <Input
              id="purchase_date"
              type="date"
              value={formData.purchase_date}
              onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Item details, quantity, etc."
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : 'Save Purchase Bill'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
