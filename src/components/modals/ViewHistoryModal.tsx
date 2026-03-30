import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDonations } from "@/hooks/useDonations";
import { useDonationHistory } from "@/hooks/useDonationHistory";
import { type Donor } from "@/hooks/useDonors";
import { History, DollarSign, Calendar, Edit2, UserPlus, Loader2 } from "lucide-react";
import { format } from "date-fns";

interface ViewHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  donor: Donor | null;
}

export function ViewHistoryModal({ open, onOpenChange, donor }: ViewHistoryModalProps) {
  const { donations, loading: donationsLoading, refetch: refetchDonations } = useDonations(donor?.id);
  const { history, loading: historyLoading, refetch: refetchHistory } = useDonationHistory(donor?.id);

  // Refetch data when modal opens with a donor
  useEffect(() => {
    if (open && donor?.id) {
      refetchDonations();
      refetchHistory();
    }
  }, [open, donor?.id, refetchDonations, refetchHistory]);

  if (!donor) return null;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'MMM dd, yyyy');
    } catch {
      return dateString;
    }
  };

  const formatDateTime = (dateString: string) => {
    try {
      return format(new Date(dateString), 'MMM dd, yyyy HH:mm');
    } catch {
      return dateString;
    }
  };

  const getActionIcon = (actionType: string) => {
    switch (actionType) {
      case 'created':
        return <UserPlus className="h-4 w-4" />;
      case 'updated':
        return <Edit2 className="h-4 w-4" />;
      default:
        return <History className="h-4 w-4" />;
    }
  };

  const getActionColor = (actionType: string) => {
    switch (actionType) {
      case 'created':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'updated':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'deleted':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getActionLabel = (actionType: string) => {
    switch (actionType) {
      case 'created':
        return 'Créé';
      case 'updated':
        return 'Modifié';
      case 'deleted':
        return 'Supprimé';
      default:
        return actionType;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-hidden" aria-describedby="view-history-description">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-primary">
            <History className="h-5 w-5" />
            Historique pour {donor.first_name} {donor.last_name}
          </DialogTitle>
        </DialogHeader>
        <p id="view-history-description" className="sr-only">
          Voir l'historique des dons et le journal des modifications pour ce donateur
        </p>
        
        <Tabs defaultValue="donations" className="h-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="donations" className="flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Dons
            </TabsTrigger>
            <TabsTrigger value="changes" className="flex items-center gap-2">
              <History className="h-4 w-4" />
              Modifications
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="donations" className="mt-4 space-y-4 max-h-[500px] overflow-y-auto">
            <div className="text-sm text-muted-foreground mb-4">
              Total des dons: {donations.length} • Montant total: {formatCurrency(donor.total_given)}
            </div>
            
            {donationsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : donations.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Aucun don enregistré pour le moment
              </div>
            ) : (
              <div className="space-y-3">
                {donations.map((donation) => (
                  <Card key={donation.id} className="border-border/50">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-accent/10 rounded-full">
                            <DollarSign className="h-4 w-4 text-accent" />
                          </div>
                          <div>
                            <div className="font-semibold text-lg">
                              {formatCurrency(donation.amount)}
                            </div>
                            <div className="text-sm text-muted-foreground flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {formatDate(donation.donation_date)}
                            </div>
                          </div>
                        </div>
                      </div>
                      {donation.notes && (
                        <div className="mt-3 p-2 bg-muted/50 rounded text-sm">
                          {donation.notes}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="changes" className="mt-4 space-y-4 max-h-[500px] overflow-y-auto">
            <div className="text-sm text-muted-foreground mb-4">
              Historique des modifications et piste d'audit
            </div>
            
            {historyLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : history.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Aucune modification enregistrée pour le moment
              </div>
            ) : (
              <div className="space-y-3">
                {history.map((change) => (
                  <Card key={change.id} className="border-border/50">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-muted rounded-full">
                          {getActionIcon(change.action_type)}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className={getActionColor(change.action_type)}>
                              {getActionLabel(change.action_type)}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {formatDateTime(change.changed_at)}
                            </span>
                          </div>
                          {change.action_type === 'created' && (
                            <div className="text-sm text-muted-foreground">
                              Profil créé
                            </div>
                          )}
                          {change.action_type === 'updated' && change.old_values && change.new_values && (
                            <div className="text-sm">
                              <div className="text-muted-foreground">
                                Informations mises à jour
                              </div>
                            </div>
                          )}
                          {change.action_type === 'deleted' && change.old_values && (
                            <div className="text-sm space-y-2">
                              {(() => {
                                const donation = change.old_values as any;
                                return (
                                  <div className="bg-destructive/5 border border-destructive/20 p-3 rounded">
                                    <div className="flex items-center justify-between mb-2">
                                      {donation.amount && (
                                        <span className="font-medium text-destructive">
                                          {parseFloat(donation.amount).toLocaleString()} €
                                        </span>
                                      )}
                                      {donation.donation_date && (
                                        <span className="text-sm text-muted-foreground">
                                          {new Date(donation.donation_date).toLocaleDateString()}
                                        </span>
                                      )}
                                    </div>
                                    {donation.deletion_reason && (
                                      <div className="text-sm text-foreground italic">
                                        "{donation.deletion_reason}"
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        <div className="flex justify-end pt-4">
          <Button onClick={() => onOpenChange(false)} variant="outline">
            Fermer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
} 