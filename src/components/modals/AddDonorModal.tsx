import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerFooter, DrawerClose } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/hooks/use-toast";
import { useDonors, type DonorInsert } from "@/hooks/useDonors";
import { useDonations, type DonationInsert } from "@/hooks/useDonations";
import { Loader2, Plus, DollarSign, UserPlus, Calendar as CalendarIcon } from "lucide-react";
import { useMediaQuery } from "usehooks-ts";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

interface AddDonorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDataChanged?: () => void;
}

export function AddDonorModal({ open, onOpenChange, onDataChanged }: AddDonorModalProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");

  if (!open) return null;

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <AddDonorContent onOpenChange={onOpenChange} onDataChanged={onDataChanged} />
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <AddDonorContent onOpenChange={onOpenChange} onDataChanged={onDataChanged} isDrawer />
    </Drawer>
  );
}

interface AddDonorContentProps {
  onOpenChange: (open: boolean) => void;
  onDataChanged?: () => void;
  isDrawer?: boolean;
}

function AddDonorContent({ onOpenChange, onDataChanged, isDrawer = false }: AddDonorContentProps) {
  const { addDonor } = useDonors();
  const { addDonation } = useDonations();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    address: "",
    phone_number: "",
    family_size: 1,
  });

  const [donationData, setDonationData] = useState({
    amount: "",
    donation_date: new Date(),
    notes: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Basic donor validation
      if (!formData.first_name.trim() || !formData.last_name.trim()) {
        toast({
          title: "Erreur", 
          description: "Le prénom et le nom sont requis",
          variant: "destructive",
        });
        return;
      }

      if (!formData.address.trim()) {
        toast({
          title: "Erreur",
          description: "L'adresse est requise",
          variant: "destructive",
        });
        return;
      }

      if (!formData.phone_number.trim()) {
        toast({
          title: "Erreur",
          description: "Le numéro de téléphone est requis", 
          variant: "destructive",
        });
        return;
      }

      // Validate donation if amount is provided
      const donationAmount = donationData.amount.trim();
      if (donationAmount) {
        const amount = parseFloat(donationAmount);
        if (isNaN(amount) || amount <= 0) {
          toast({
            title: "Erreur",
            description: "Veuillez entrer un montant de don valide ou laisser vide",
            variant: "destructive",
          });
          return;
        }
      }

      const donorData: DonorInsert = {
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        address: formData.address.trim(),
        phone_number: formData.phone_number.trim(),
        family_size: formData.family_size,
      };

      // Create the donor first
      const newDonor = await addDonor(donorData);
      
      // If there's a donation amount, create the initial donation
      if (donationAmount && newDonor) {
        const initialDonation: DonationInsert = {
          donor_id: newDonor.id,
          amount: parseFloat(donationAmount),
          donation_date: donationData.donation_date.toISOString(),
          notes: donationData.notes.trim() || null,
        };

        await addDonation(initialDonation);
        
        toast({
          title: "Succès",
          description: "Donateur ajouté avec son don initial",
        });
      } else {
        toast({
          title: "Succès",
          description: "Donateur ajouté avec succès",
        });
      }

      // Reset form and close modal first
      setFormData({
        first_name: "",
        last_name: "",
        address: "",
        phone_number: "",
        family_size: 1,
      });
      setDonationData({
        amount: "",
        donation_date: new Date(),
        notes: "",
      });
      onOpenChange(false);
      
      // Notify parent that data was changed (after closing)
      setTimeout(() => {
        onDataChanged?.();
      }, 50);
    } catch (error) {
      // Error handling is done in the hooks
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleDonationChange = (field: string, value: string | Date) => {
    setDonationData(prev => ({ ...prev, [field]: value }));
  };

  const ContentWrapper = isDrawer ? DrawerContent : DialogContent;
  const HeaderWrapper = isDrawer ? DrawerHeader : DialogHeader;
  const TitleWrapper = isDrawer ? DrawerTitle : DialogTitle;
  const FooterWrapper = isDrawer ? DrawerFooter : 'div';

  return (
    <ContentWrapper className={isDrawer ? "max-h-[90vh]" : "sm:max-w-[600px] max-h-[90vh] overflow-y-auto"} aria-describedby="add-donor-description">
      <HeaderWrapper>
        <TitleWrapper className="flex items-center gap-2 text-primary">
          <UserPlus className="h-5 w-5" />
          Ajouter un nouveau donateur
        </TitleWrapper>
        <p id="add-donor-description" className="sr-only">
          Formulaire pour ajouter un nouveau donateur au système avec un don initial optionnel
        </p>
      </HeaderWrapper>
      
      <form onSubmit={handleSubmit} className={`space-y-6 ${isDrawer ? 'px-4 overflow-y-auto' : 'p-6'}`}>
        {/* Donor Information Section */}
        <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <UserPlus className="h-5 w-5" />
                Informations du donateur
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first_name">Prénom</Label>
                  <Input
                    id="first_name"
                    placeholder="Ahmad"
                    value={formData.first_name}
                    onChange={(e) => handleInputChange("first_name", e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last_name">Nom</Label>
                  <Input
                    id="last_name"
                    placeholder="Hassan"
                    value={formData.last_name}
                    onChange={(e) => handleInputChange("last_name", e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone_number">Numéro de téléphone</Label>
                  <Input
                    id="phone_number"
                    placeholder="(555) 123-4567"
                    value={formData.phone_number}
                    onChange={(e) => handleInputChange("phone_number", e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="family_size">Taille de famille</Label>
                  <Input
                    id="family_size"
                    type="number"
                    min="1"
                    value={formData.family_size}
                    onChange={(e) => handleInputChange("family_size", parseInt(e.target.value) || 1)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Adresse</Label>
                <Textarea
                  id="address"
                  placeholder="123 Rue Principale, Springfield, IL 62701"
                  value={formData.address}
                  onChange={(e) => handleInputChange("address", e.target.value)}
                  required
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>

          <Separator />

          {/* Initial Donation Section */}
          <Card className="border-accent/20 bg-accent/5">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Don initial (Optionnel)
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Si cette personne fait un don maintenant, vous pouvez l'enregistrer directement
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="initial_amount">Montant (€)</Label>
                  <Input
                    id="initial_amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="0.00"
                    value={donationData.amount}
                    onChange={(e) => handleDonationChange("amount", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="initial_date">Date du don</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant={"outline"}
                        className={`w-full justify-start text-left font-normal ${!donationData.donation_date && "text-muted-foreground"}`}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {donationData.donation_date ? format(donationData.donation_date, "PPP", { locale: fr }) : <span>Choisir une date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={donationData.donation_date}
                        onSelect={(date) => handleDonationChange("donation_date", date || new Date())}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="initial_notes">Notes (Optionnel)</Label>
                <Textarea
                  id="initial_notes"
                  placeholder="Notes concernant ce don initial..."
                  value={donationData.notes}
                  onChange={(e) => handleDonationChange("notes", e.target.value)}
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>

        <FooterWrapper className={isDrawer ? "" : "flex justify-end gap-3 pt-4"}>
          {isDrawer ? (
            <DrawerClose asChild>
              <Button 
                type="button" 
                variant="outline" 
                disabled={loading}
              >
                Annuler
              </Button>
            </DrawerClose>
          ) : (
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Annuler
            </Button>
          )}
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
                <Plus className="w-4 h-4 mr-2" />
                {donationData.amount ? "Ajouter avec don" : "Ajouter le donateur"}
              </>
            )}
          </Button>
        </FooterWrapper>
        </form>
      </ContentWrapper>
  );
} 