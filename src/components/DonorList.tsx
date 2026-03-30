import { useState } from "react";
import { ChevronDown, Plus, History, Phone, MapPin, Users, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { type Donor } from "@/hooks/useDonors";

interface DonorListProps {
  donors: Donor[];
  onEdit: (donor: Donor) => void;
  onViewHistory: (donor: Donor) => void;
  userRole: 'read-only' | 'editor';
}

export function DonorList({ donors, onEdit, onViewHistory, userRole }: DonorListProps) {
  const [openItemId, setOpenItemId] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      {donors.map((donor) => {
        const isExpanded = openItemId === donor.donor_id;
        
        return (
          <Collapsible 
            key={donor.donor_id} 
            open={isExpanded} 
            onOpenChange={(isOpen) => setOpenItemId(isOpen ? donor.donor_id : null)}
            className="border border-border/50 rounded-lg bg-card/50 backdrop-blur-sm transition-all duration-300 ease-in-out hover:bg-card/80 focus-within:ring-2 focus-within:ring-primary/50"
          >
            <div className="p-3">
              <div className="flex items-center justify-between gap-2">
                <CollapsibleTrigger asChild>
                  <button className="flex items-center gap-3 flex-1 text-left group">
                    <div className="bg-gradient-to-br from-primary/20 to-accent/20 h-10 w-10 rounded-full flex items-center justify-center text-primary font-bold shrink-0">
                      {donor.first_name.charAt(0)}{donor.last_name.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-primary group-hover:text-accent transition-colors">
                        {donor.first_name} {donor.last_name}
                      </h3>
                      <p className="text-sm font-bold text-accent">
                        {donor.total_given.toLocaleString()} €
                      </p>
                    </div>
                    <ChevronDown className={`h-5 w-5 text-muted-foreground transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''} hidden sm:block`} />
                  </button>
                </CollapsibleTrigger>
                
                {userRole === 'editor' && (
                  <div className="flex gap-1">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-full hover:bg-primary/10"
                      onClick={() => onViewHistory(donor)}
                      title="Voir l'historique"
                    >
                      <History className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-full hover:bg-accent/10"
                      onClick={() => onEdit(donor)}
                      title="Ajouter un don"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <CollapsibleContent>
              <div className="border-t border-border/30 px-4 py-3 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <div className="flex items-start gap-3">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <span className="text-foreground">{donor.address}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    <span className="text-foreground font-mono">{donor.phone_number}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <Users className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    <span className="text-foreground">
                      Taille de famille: <span className="font-medium">{donor.family_size}</span>
                    </span>
                  </div>

                  {donor.last_donation_date && (
                    <div className="flex items-center gap-3">
                      <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <span className="text-muted-foreground">
                        Dernier don: {new Date(donor.last_donation_date).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border/20 mt-3">
                  <p className="text-xs text-muted-foreground font-mono">
                    ID: {donor.donor_id}
                  </p>
                  
                  {donor.is_modified && (
                    <Badge variant="outline" className="text-xs">
                      <History className="h-3 w-3 mr-1" />
                      Modifié
                    </Badge>
                  )}
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        );
      })}
    </div>
  );
}