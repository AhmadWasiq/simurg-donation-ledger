import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerFooter, DrawerClose } from "@/components/ui/drawer";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { type Donor } from "@/hooks/useDonors";
import { useDonations, type DonationInsert } from "@/hooks/useDonations";
import { Loader2, DollarSign, Calendar as CalendarIcon, Plus, Trash2, AlertTriangle, X } from "lucide-react";
import { format } from "date-fns";
import { useMediaQuery } from "usehooks-ts";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { fr } from "date-fns/locale";

interface EditDonorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  donor: Donor | null;
  onDataChanged?: () => void;
}

export function EditDonorModal({ open, onOpenChange, donor, onDataChanged }: EditDonorModalProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");

  if (!open) return null;

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <EditDonationContent 
          donor={donor} 
          onDataChanged={onDataChanged} 
          onOpenChange={onOpenChange}
        />
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <EditDonationContent 
        donor={donor} 
        onDataChanged={onDataChanged} 
        onOpenChange={onOpenChange} 
        isDrawer
      />
    </Drawer>
  );
}

// Separate content component to be used by both Dialog and Drawer
interface EditDonationContentProps {
  donor: Donor | null;
  onDataChanged?: () => void;
  onOpenChange: (open: boolean) => void;
  isDrawer?: boolean;
}

function EditDonationContent({ donor, onDataChanged, onOpenChange, isDrawer = false }: EditDonationContentProps) {
  const { donations, addDonation, deleteDonation, loading: donationsLoading, refetch: refetchDonations } = useDonations(donor?.id);
  const [donationLoading, setDonationLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [donationToDelete, setDonationToDelete] = useState<string | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [deletionLoading, setDeletionLoading] = useState(false);
  
  const [donationData, setDonationData] = useState({
    amount: "",
    donation_date: new Date(),
    notes: "",
  });

  // Refetch donations when donor changes to ensure fresh data
  useEffect(() => {
    if (donor?.id) {
      refetchDonations();
    }
  }, [donor?.id, refetchDonations]);

  const handleAddDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!donor) return;

    setDonationLoading(true);

    try {
      const amount = parseFloat(donationData.amount);
      if (isNaN(amount) || amount <= 0) {
        toast({
          title: "Erreur",
          description: "Veuillez entrer un montant de don valide",
          variant: "destructive",
        });
        return;
      }

      const newDonation: DonationInsert = {
        donor_id: donor.id,
        amount: amount,
        donation_date: donationData.donation_date.toISOString(),
        notes: donationData.notes.trim() || null,
      };

      await addDonation(newDonation);
      
      // Notify parent that data was changed
      onDataChanged?.();
      
      // Reset donation form
      setDonationData({
        amount: "",
        donation_date: new Date(),
        notes: "",
      });

      toast({
        title: "Succès",
        description: "Don ajouté avec succès",
      });
    } catch (error) {
      // Error handling is done in the hook
    } finally {
      setDonationLoading(false);
    }
  };

  const handleDeleteDonation = (donationId: string) => {
    setDonationToDelete(donationId);
    setDeleteReason("");
    setDeleteDialogOpen(true);
  };

  const confirmDeleteDonation = async () => {
    if (!donationToDelete || !deleteReason.trim()) {
      toast({
        title: "Erreur",
        description: "La raison de suppression est obligatoire",
        variant: "destructive",
      });
      return;
    }

    setDeletionLoading(true);

    try {
      // Pass the deletion reason to the delete function for audit logging
      await deleteDonation(donationToDelete, deleteReason.trim());
      
      // Notify parent that data was changed
      onDataChanged?.();
      
      toast({
        title: "Succès",
        description: "Don supprimé avec succès",
      });

      // Close dialog and reset state
      setDeleteDialogOpen(false);
      setDonationToDelete(null);
      setDeleteReason("");
    } catch (error) {
      // Error handling is done in the hook
    } finally {
      setDeletionLoading(false);
    }
  };

  const handleDonationChange = (field: string, value: string | Date) => {
    setDonationData(prev => ({ ...prev, [field]: value }));
  };

  if (!donor) return null;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'dd/MM/yyyy');
    } catch {
      return dateString;
    }
  };

  const ContentWrapper = isDrawer ? DrawerContent : DialogContent;
  const HeaderWrapper = isDrawer ? DrawerHeader : DialogHeader;
  const TitleWrapper = isDrawer ? DrawerTitle : DialogTitle;

  return (
    <>
      <ContentWrapper className={isDrawer ? "max-h-[90vh]" : "sm:max-w-[700px] max-h-[80vh] overflow-hidden"} aria-describedby="edit-donor-description">
        <HeaderWrapper>
          <TitleWrapper className="flex items-center gap-2 text-primary">
            <DollarSign className="h-5 w-5" />
            Gérer les dons - {donor.first_name} {donor.last_name}
          </TitleWrapper>
          <p id="edit-donor-description" className="sr-only">Interface pour gérer les dons de ce donateur</p>
        </HeaderWrapper>

        <div className={isDrawer ? "px-4 overflow-y-auto" : "space-y-4 max-h-[calc(80vh-150px)] overflow-y-auto px-6 pb-6"}>
          {/* Donor Info Summary */}
          <div className="bg-muted/50 p-3 rounded-lg mb-4">
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <div>
                <span className="text-muted-foreground">ID:</span>
                <span className="ml-2 font-mono">{donor.donor_id}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Famille:</span>
                <span className="ml-2">{donor.family_size}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Tél:</span>
                <span className="ml-2 font-mono">{donor.phone_number}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Total:</span>
                <span className="ml-2 font-semibold text-accent">{formatCurrency(donor.total_given)}</span>
              </div>
              <div className="col-span-2 mt-1">
                <span className="text-muted-foreground">Adresse:</span>
                <span className="ml-2">{donor.address}</span>
              </div>
            </div>
          </div>
          
          {/* Add New Donation Form */}
          <Card className="border-accent/20 bg-accent/5">
            <CardHeader className="p-4">
              <CardTitle className="text-base flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Ajouter un nouveau don
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <form onSubmit={handleAddDonation} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="donation_amount">Montant (€)</Label>
                    <Input
                      id="donation_amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      placeholder="0.00"
                      value={donationData.amount}
                      onChange={(e) => handleDonationChange("amount", e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="donation_date">Date</Label>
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
                  <Label htmlFor="donation_notes">Notes (Optionnel)</Label>
                  <Textarea
                    id="donation_notes"
                    placeholder="Notes concernant ce don..."
                    value={donationData.notes}
                    onChange={(e) => handleDonationChange("notes", e.target.value)}
                    rows={2}
                  />
                </div>

                <Button 
                  type="submit" 
                  disabled={donationLoading}
                  className="w-full bg-gradient-to-r from-accent to-accent hover:from-accent/90 hover:to-accent/90"
                >
                  {donationLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Ajout en cours...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 mr-2" />
                      Ajouter le don
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Donations List */}
          <div className="space-y-3 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">
                Historique des dons
              </h3>
              <Badge variant="outline">
                {donations.length} don{donations.length !== 1 ? 's' : ''}
              </Badge>
            </div>

            {donationsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : donations.length === 0 ? (
              <Card className="border-border/50">
                <CardContent className="text-center py-8">
                  <DollarSign className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">Aucun don enregistré</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {donations.map((donation) => (
                  <Card key={donation.id} className="border-border/50">
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-accent/10 rounded-full">
                            <DollarSign className="h-4 w-4 text-accent" />
                          </div>
                          <div>
                            <div className="font-semibold text-base">
                              {formatCurrency(donation.amount)}
                            </div>
                            <div className="text-sm text-muted-foreground flex items-center gap-1">
                              <CalendarIcon className="h-3 w-3" />
                              {formatDate(donation.donation_date)}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteDonation(donation.id)}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 w-8"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      {donation.notes && (
                        <div className="mt-2 p-2 bg-muted/50 rounded text-sm">
                          {donation.notes}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>

        {isDrawer ? (
          <DrawerFooter className="pt-2">
            <DrawerClose asChild>
              <Button variant="outline">Fermer</Button>
            </DrawerClose>
          </DrawerFooter>
        ) : (
          <div className="flex justify-end pt-4 px-6 pb-4 border-t">
            <Button onClick={() => onOpenChange(false)} variant="outline">
              Fermer
            </Button>
          </div>
        )}
      </ContentWrapper>
      
      {/* Delete Confirmation Dialog - remains a Dialog on all screens */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Confirmer la suppression du don
            </AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Le don sera définitivement supprimé et le donateur sera marqué comme modifié.
            </AlertDialogDescription>
          </AlertDialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="delete_reason" className="text-sm font-medium">
                Raison de la suppression <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="delete_reason"
                placeholder="Expliquez pourquoi ce don doit être supprimé (obligatoire)..."
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                required
                rows={3}
                className="resize-none"
              />
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel 
              onClick={() => {
                setDeleteDialogOpen(false);
                setDonationToDelete(null);
                setDeleteReason("");
              }}
              disabled={deletionLoading}
            >
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteDonation}
              disabled={deletionLoading || !deleteReason.trim()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletionLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Suppression...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Supprimer définitivement
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
} 