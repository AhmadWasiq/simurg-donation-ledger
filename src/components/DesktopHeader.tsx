
import { Button } from "@/components/ui/button";
import { LogOut, User as UserIcon, TrendingUp, Users, Calendar, BarChart3 } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { Badge } from "@/components/ui/badge";

interface DesktopHeaderProps {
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

export function DesktopHeader({ user, statistics, onSignOut }: DesktopHeaderProps) {
  return (
    <div className="hidden md:block border-b border-border/20 bg-gradient-to-r from-card/80 to-cream/30 backdrop-blur-md sticky top-0 z-50 shadow-sm">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Left Side - Logo and Title */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <img 
                src="/lovable-uploads/0722b0b2-a49d-46f1-9591-8c06d3a181e2.png" 
                alt="Simurg et Zal Logo" 
                className="h-12 w-12 rounded-lg shadow-md"
              />
              <div>
                <h1 className="text-xl font-bold text-primary">Tableau de bord</h1>
                <p className="text-sm text-muted-foreground">
                  Gestion des dons et donateurs
                </p>
              </div>
            </div>
            
            {/* Quick Stats in Header */}
            <div className="flex items-center gap-4 ml-8">
              <div className="flex items-center gap-2 px-3 py-2 bg-background/60 rounded-lg border border-border/20 backdrop-blur-sm">
                <Users className="h-4 w-4 text-primary" />
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Donateurs</p>
                  <p className="text-sm font-semibold text-primary">{statistics.totalDonors}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 px-3 py-2 bg-background/60 rounded-lg border border-border/20 backdrop-blur-sm">
                <Calendar className="h-4 w-4 text-teal" />
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Ce mois</p>
                  <p className="text-sm font-semibold text-teal">{statistics.thisMonthTotal.toLocaleString()} €</p>
                </div>
              </div>

              <div className="flex items-center gap-2 px-3 py-2 bg-background/60 rounded-lg border border-border/20 backdrop-blur-sm">
                <BarChart3 className="h-4 w-4 text-sage" />
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Don moyen</p>
                  <p className="text-sm font-semibold text-sage">{Math.round(statistics.averageDonation).toLocaleString()} €</p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Right Side - User Profile and Actions */}
          <div className="flex items-center gap-4">
            {/* User Profile Section */}
            <div className="flex items-center gap-3 px-4 py-2 bg-background/60 rounded-lg border border-border/20 backdrop-blur-sm">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-primary/20 to-accent/20 rounded-full flex items-center justify-center">
                  <UserIcon className="h-4 w-4 text-primary" />
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground max-w-[200px] truncate">
                    {user?.email}
                  </p>
                </div>
              </div>
            </div>
            
            {/* Sign Out Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={onSignOut}
              className="px-4 py-2 h-auto bg-gradient-to-r from-destructive/10 to-red-500/10 hover:from-destructive/20 hover:to-red-500/20 border border-destructive/20 hover:border-destructive/30 text-destructive hover:text-destructive transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <LogOut className="h-4 w-4 mr-2" />
              <span className="font-medium">Se déconnecter</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
} 