import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { useDonations, type DonationInsert } from "@/hooks/useDonations";
import { type Donor } from "@/hooks/useDonors";
import { Loader2, DollarSign } from "lucide-react";

interface AddDonationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  donor: Donor | null;
  onDataChanged?: () => void;
}

export function AddDonationModal({ open, onOpenChange, donor, onDataChanged }: AddDonationModalProps) {
  const { addDonation } = useDonations();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    amount: "",
    donation_date: new Date().toISOString().split('T')[0], // Today's date
    notes: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!donor) return;
    
    setLoading(true);

    try {
      // Basic validation
      const amount = parseFloat(formData.amount);
      if (isNaN(amount) || amount <= 0) {
        toast({
          title: "Erreur",
          description: "Veuillez entrer un montant de don valide",
          variant: "destructive",
        });
        return;
      }

      if (!formData.donation_date) {
        toast({
          title: "Erreur",
          description: "La date du don est requise",
          variant: "destructive",
        });
        return;
      }

      const donationData: DonationInsert = {
        donor_id: donor.id,
        amount: amount,
        donation_date: formData.donation_date,
        notes: formData.notes.trim() || null,
      };

      await addDonation(donationData);
      
      // Notify parent that data was changed (BEFORE closing modal)
      onDataChanged?.();
      
      // Reset form and close modal
      setFormData({
        amount: "",
        donation_date: new Date().toISOString().split('T')[0],
        notes: "",
      });
      onOpenChange(false);
    } catch (error) {
      // Error handling is done in the hook
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  if (!donor) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px]" aria-describedby="add-donation-description">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-primary">
            <DollarSign className="h-5 w-5" />
            Ajouter un don pour {donor.first_name} {donor.last_name}
          </DialogTitle>
        </DialogHeader>
        <p id="add-donation-description" className="sr-only">
          Formulaire pour ajouter un nouveau don pour ce donateur
        </p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="donation_amount">Montant du don (€)</Label>
            <Input
              id="donation_amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={formData.amount}
              onChange={(e) => handleInputChange("amount", e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="donation_date">Date du don</Label>
            <Input
              id="donation_date"
              type="date"
              value={formData.donation_date}
              onChange={(e) => handleInputChange("donation_date", e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="donation_notes">Notes (Optionnel)</Label>
            <Textarea
              id="donation_notes"
              placeholder="Toute note supplémentaire concernant ce don..."
              value={formData.notes}
              onChange={(e) => handleInputChange("notes", e.target.value)}
              rows={3}
            />
          </div>

          <div className="bg-muted/50 p-3 rounded-lg">
            <div className="text-sm text-muted-foreground mb-1">Total actuel</div>
            <div className="text-lg font-semibold text-foreground">
              {donor.total_given.toLocaleString()} €
            </div>
            {formData.amount && !isNaN(parseFloat(formData.amount)) && (
              <>
                <div className="text-sm text-muted-foreground mt-2 mb-1">Nouveau total (après ce don)</div>
                <div className="text-lg font-bold text-accent">
                  {(donor.total_given + parseFloat(formData.amount)).toLocaleString()} €
                </div>
              </>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Annuler
            </Button>
            <Button 
              type="submit" 
              disabled={loading}
              className="bg-gradient-to-r from-accent via-accent to-accent/90 hover:from-accent/90 hover:via-accent/80 hover:to-accent/70 text-accent-foreground shadow-lg hover:shadow-xl border border-accent/20 hover:border-accent/40 transition-all duration-200 font-medium"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Ajout en cours...
                </>
              ) : (
                <>
                  <DollarSign className="w-4 h-4 mr-2" />
                  Ajouter le don
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
} 