import { useState } from "react";
import { Plus, History, Phone, MapPin, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { type Donor } from "@/hooks/useDonors";


interface DonorCardProps {
  donor: Donor;
  onEdit: (donor: Donor) => void;
  onViewHistory: (donor: Donor) => void;
  userRole: 'read-only' | 'editor';
}

export function DonorCard({ 
  donor, 
  onEdit, 
  onViewHistory, 
  userRole 
}: DonorCardProps) {

  return (
    <Card 
      className="group relative transition-all duration-300 ease-in-out border-border/50 bg-card/50 backdrop-blur-sm hover:bg-card/80 hover:shadow-elegant focus-within:ring-2 focus-within:ring-primary/50 focus-within:ring-offset-2 focus-within:ring-offset-background"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onViewHistory(donor);
        }
      }}
    >
      <div className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1 cursor-pointer" onClick={() => onViewHistory(donor)}>
            <div className="flex items-center gap-3 mb-1">
              <div className="bg-gradient-to-br from-primary/20 to-accent/20 h-10 w-10 rounded-full flex items-center justify-center text-primary font-bold text-lg">
                {donor.first_name.charAt(0)}{donor.last_name.charAt(0)}
              </div>
              <div>
                <CardTitle className="font-semibold text-base text-primary group-hover:text-accent transition-colors">
                  {donor.first_name} {donor.last_name}
                </CardTitle>
                <p className="text-xs text-muted-foreground font-mono">
                  ID: {donor.donor_id}
                </p>
              </div>
            </div>
          </div>
          
          {userRole === 'editor' && (
            <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full hover:bg-primary/10"
                onClick={(e) => {
                  e.stopPropagation();
                  onViewHistory(donor);
                }}
                title="Voir l'historique"
              >
                <History className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full hover:bg-accent/10"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(donor);
                }}
                title="Ajouter un don"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>

        <CardContent className="p-0 mt-3 space-y-2 text-sm" onClick={() => onViewHistory(donor)}>
          <div className="flex items-start gap-2">
            <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
            <span className="text-foreground truncate">{donor.address}</span>
          </div>

          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-muted-foreground" />
            <span className="text-foreground font-mono">{donor.phone_number}</span>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-border/20 mt-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-foreground">
                Famille: <span className="font-medium">{donor.family_size}</span>
              </span>
            </div>

            <div className="text-right">
              <span className="font-bold text-lg text-accent">
                {donor.total_given.toLocaleString()} €
              </span>
              {donor.last_donation_date && (
                <p className="text-xs text-muted-foreground">
                  Dernier don {new Date(donor.last_donation_date).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </div>
    </Card>
  );
}