
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu, LogOut, Wallet } from "lucide-react";
import type { User } from "@supabase/supabase-js";

interface MobileHeaderProps {
  user: User | null;
  statistics: {
    totalCollected: number;
    totalDonors: number;
    averageDonation: number;
    thisMonthTotal: number;
    thisMonthCount: number;
  };
  onSignOut: () => void;
}

export function MobileHeader({ user, statistics, onSignOut }: MobileHeaderProps) {
  return (
    <div className="md:hidden p-3 border-b border-border/20 bg-card/60 backdrop-blur-sm sticky top-0 z-50 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <img 
          src="/lovable-uploads/0722b0b2-a49d-46f1-9591-8c06d3a181e2.png" 
          alt="Simurg et Zal Logo" 
          className="h-9"
        />
        <div className="p-2 rounded-lg bg-gradient-to-br from-background to-cream/50 border border-border/20 shadow-sm">
          <p className="text-xs text-muted-foreground leading-tight">Total collecté</p>
          <p className="text-lg font-bold text-accent leading-tight">
            {statistics.totalCollected.toLocaleString()} €
          </p>
        </div>
      </div>

      <Sheet>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon">
            <Menu className="h-6 w-6 text-primary" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-full max-w-xs bg-card/95 backdrop-blur-lg border-l border-border/30">
          <div className="flex flex-col h-full">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-6">
                <img 
                  src="/lovable-uploads/0722b0b2-a49d-46f1-9591-8c06d3a181e2.png" 
                  alt="Simurg et Zal Logo" 
                  className="h-10"
                />
                <div>
                  <h2 className="text-lg font-bold text-primary">Simurg et Zal</h2>
                  <p className="text-sm text-muted-foreground truncate">{user?.email}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-gradient-to-br from-background to-cream/50 border border-border/20 shadow-sm">
                  <p className="text-sm text-muted-foreground mb-1 flex items-center gap-2"><Wallet className="h-4 w-4" /> Total collecté</p>
                  <p className="text-3xl font-bold text-accent">
                    {statistics.totalCollected.toLocaleString()} €
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-auto p-4 border-t border-border/20">
              <Button
                variant="outline"
                onClick={onSignOut}
                className="w-full hover:bg-destructive hover:text-destructive-foreground"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Se déconnecter
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
} 