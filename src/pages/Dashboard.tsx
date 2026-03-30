import { useState, useMemo, useEffect } from "react";
import { DonorList } from "@/components/DonorList";
import { useDonors, type Donor } from "@/hooks/useDonors";
import { useDonations } from "@/hooks/useDonations";
import { AddDonorModal } from "@/components/modals/AddDonorModal";
import { EditDonorModal } from "@/components/modals/EditDonorModal";
import { ViewHistoryModal } from "@/components/modals/ViewHistoryModal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Users, TrendingUp, Calendar, Loader2, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { User } from "@supabase/supabase-js";
import { MobileHeader } from "@/components/MobileHeader";
import { DesktopHeader } from "@/components/DesktopHeader";
import { useMediaQuery } from "usehooks-ts";

type UserRole = 'read-only' | 'editor';

export default function Dashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<UserRole>(() => {
    // Initialize from localStorage to persist across refreshes
    const savedRole = localStorage.getItem('userRole') as UserRole;
    return savedRole || 'read-only';
  });
  const [dataChanged, setDataChanged] = useState(false); // Track if data was actually modified
  const [isRefreshing, setIsRefreshing] = useState(false); // Track when refreshing data
  const navigate = useNavigate();
  const { donors, loading: donorsLoading, refetch: refetchDonors } = useDonors();
  const { donations, loading: donationsLoading, refetch: refetchDonations } = useDonations();
  const isDesktop = useMediaQuery("(min-width: 768px)");

  // Modal states
  const [addDonorOpen, setAddDonorOpen] = useState(false);
  const [editDonorOpen, setEditDonorOpen] = useState(false);
  const [viewHistoryOpen, setViewHistoryOpen] = useState(false);
  const [selectedDonor, setSelectedDonor] = useState<Donor | null>(null);

  // Remove localStorage-based refresh approach

  useEffect(() => {
    // Get current session and set up auth listener
    const getSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          setUser(session.user);
          // Get role from user metadata or profile lookup
          await fetchUserRole(session.user.id);
        }
      } catch (error) {
        console.error('Error getting session:', error);
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      try {
        if (session?.user) {
          setUser(session.user);
          await fetchUserRole(session.user.id);
        } else {
          setUser(null);
          setUserRole('read-only');
          localStorage.removeItem('userRole');
        }
      } catch (error) {
        console.error('Error in auth state change:', error);
      }
    });

    getSession();

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserRole = async (userId: string) => {
    try {
      // Simple, direct query for role only
      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();

      if (!error && data?.role) {
        const role = data.role as UserRole;
        setUserRole(role);
        localStorage.setItem('userRole', role);
      } else {
        // Fallback: create profile if it doesn't exist
        const { error: insertError } = await supabase
          .from('profiles')
          .insert([{ id: userId, role: 'read-only' }]);

        if (!insertError) {
          setUserRole('read-only');
          localStorage.setItem('userRole', 'read-only');
        }
      }
    } catch (error) {
      console.error('Error fetching user role:', error);
      setUserRole('read-only'); // Safe fallback
      localStorage.setItem('userRole', 'read-only');
    }
  };

  // Calculate real statistics
  const statistics = useMemo(() => {
    const totalDonors = donors.length;
    const totalCollected = donors.reduce((sum, donor) => sum + donor.total_given, 0);

    // Calculate average donation per donation (not per donor)
    const totalDonations = donations.length;
    const averageDonation = totalDonations > 0 ? totalCollected / totalDonations : 0;

    // Calculate current month donations
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();

    const thisMonthDonations = donations.filter(donation => {
      const donationDate = new Date(donation.donation_date);
      return donationDate.getMonth() === currentMonth &&
             donationDate.getFullYear() === currentYear;
    });

    const thisMonthTotal = thisMonthDonations.reduce((sum, donation) => sum + donation.amount, 0);

    return {
      totalDonors,
      totalCollected,
      averageDonation,
      thisMonthTotal,
      thisMonthCount: thisMonthDonations.length
    };
  }, [donors, donations]);

  // Filter donors based on search query
  const filteredDonors = useMemo(() => {
    if (!searchQuery.trim()) return donors;

    const query = searchQuery.toLowerCase();
    return donors.filter(donor =>
      donor.first_name.toLowerCase().includes(query) ||
      donor.last_name.toLowerCase().includes(query) ||
      donor.donor_id.toLowerCase().includes(query)
    );
  }, [donors, searchQuery]);

  const handleAddDonor = () => {
    setAddDonorOpen(true);
    setDataChanged(false); // Reset change tracking
  };

  const handleEditDonor = async (donor: Donor) => {
    setIsRefreshing(true);
    try {
      // Comprehensive data refresh before opening modal
      await Promise.all([refetchDonors(), refetchDonations()]);
      
      // Find the updated donor data
      const updatedDonor = donors.find(d => d.id === donor.id) || donor;
      setSelectedDonor(updatedDonor);
      setEditDonorOpen(true);
      setDataChanged(false);
    } catch (error) {
      console.error('Error refreshing data for edit:', error);
      // Fallback to original donor if refresh fails
      setSelectedDonor(donor);
      setEditDonorOpen(true);
      setDataChanged(false);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleViewHistory = async (donor: Donor) => {
    setIsRefreshing(true);
    try {
      // Comprehensive data refresh before opening modal
      await Promise.all([refetchDonors(), refetchDonations()]);
      
      // Find the updated donor data
      const updatedDonor = donors.find(d => d.id === donor.id) || donor;
      setSelectedDonor(updatedDonor);
      setViewHistoryOpen(true);
    } catch (error) {
      console.error('Error refreshing data for history view:', error);
      // Fallback to original donor if refresh fails
      setSelectedDonor(donor);
      setViewHistoryOpen(true);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Close modal handlers - only refetch if data actually changed
  const handleAddDonorClose = (open: boolean) => {
    setAddDonorOpen(open);
    if (!open) {
      // Only refetch if the modal was actually used to add data
      // The AddDonorModal will trigger this through successful submission
      if (dataChanged) {
        // Refetch both donors and donations since adding a donor might include a donation
        Promise.all([refetchDonors(), refetchDonations()]).catch(error => {
          console.error('Error refreshing data after adding donor:', error);
        });
        setDataChanged(false);
      }
    }
  };

  const handleEditDonorClose = (open: boolean) => {
    setEditDonorOpen(open);
    if (!open) {
      setSelectedDonor(null);
      // Only refetch if data was actually modified
      if (dataChanged) {
        // Refetch both donors and donations since editing might include adding/deleting donations
        Promise.all([refetchDonors(), refetchDonations()]).catch(error => {
          console.error('Error refreshing data after editing donor:', error);
        });
        setDataChanged(false);
      }
    }
  };

  const handleViewHistoryClose = (open: boolean) => {
    setViewHistoryOpen(open);
    if (!open) {
      setSelectedDonor(null);
      // View history doesn't change data, so no refetch needed
    }
  };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({
        title: "Erreur",
        description: "Échec de la déconnexion",
        variant: "destructive",
      });
    } else {
      localStorage.removeItem('userRole');
      navigate("/auth");
    }
  };

  // Callback to mark data as changed and refresh (called by modals when they successfully modify data)
  const markDataChanged = () => {
    setDataChanged(true);
    // Refresh data to show changes (non-blocking)
    Promise.all([refetchDonors(), refetchDonations()]).catch(error => {
      console.error('Error refreshing data:', error);
    });
  };

  // Show loading only for initial load, not on subsequent data changes
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cream to-sage">
        <div className="text-center">
          <Loader2 className="h-12 w-12 text-primary mx-auto mb-4 animate-spin" />
          <div className="text-primary text-lg">Chargement...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-subtle relative">
      {isDesktop ? (
        <DesktopHeader user={user} statistics={statistics} onSignOut={handleSignOut} />
      ) : (
        <MobileHeader user={user} statistics={statistics} onSignOut={handleSignOut} />
      )}

      <main className="container mx-auto px-4 sm:px-6 py-6">
        {/* Show inline loading for data refreshes instead of full screen */}
        {(donorsLoading || donationsLoading) && !user && (
          <div className="fixed top-20 right-6 bg-card border border-border rounded-lg p-3 shadow-lg z-50">
            <div className="flex items-center gap-2 text-sm">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span className="text-muted-foreground">Mise à jour...</span>
            </div>
          </div>
        )}



        {/* Search Bar, Stats & Add Button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Rechercher des donateurs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-border/50 rounded-lg bg-card/50 backdrop-blur-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50"
            />
          </div>
          
          <div className="flex items-center gap-4 w-full sm:w-auto">
            {isDesktop && (
              <div className="flex items-center h-10 gap-3 px-4 bg-background/60 rounded-lg border border-border/20 backdrop-blur-sm">
                <TrendingUp className="h-4 w-4 text-accent" />
                <div>
                  <p className="text-xs text-muted-foreground leading-tight">Total collecté</p>
                  <p className="text-base font-bold text-accent leading-tight mt-1">{statistics.totalCollected.toLocaleString()} €</p>
                </div>
              </div>
            )}

            {userRole === 'editor' && (
              <Button 
                onClick={handleAddDonor}
                className="bg-gradient-to-r from-accent via-accent to-accent/90 hover:from-accent/90 hover:via-accent/80 hover:to-accent/70 text-accent-foreground shadow-lg hover:shadow-xl border border-accent/20 hover:border-accent/40 transition-all duration-200 shrink-0 w-full sm:w-auto font-medium"
              >
                <Plus className="h-4 w-4 mr-1 sm:mr-2" />
                <span className="hidden sm:inline">Ajouter un donateur</span>
                <span className="sm:hidden">Ajouter</span>
              </Button>
            )}
          </div>
        </div>

        {/* Donors List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-semibold text-primary">
              Annuaire des donateurs
              {searchQuery && (
                <span className="text-muted-foreground text-sm sm:text-base ml-2">
                  ({filteredDonors.length} sur {donors.length})
                </span>
              )}
            </h2>
          </div>

          {filteredDonors.length === 0 ? (
            <Card className="border-border/50 bg-gradient-to-br from-card to-cream">
              <CardContent className="text-center py-12">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-2">
                  {searchQuery ? "Aucun donateur trouvé" : "Aucun donateur pour le moment"}
                </h3>
                <p className="text-muted-foreground mb-4">
                  {searchQuery
                    ? "Essayez d'ajuster vos termes de recherche"
                    : userRole === 'editor'
                      ? "Commencez par ajouter votre premier donateur"
                      : "Aucun donateur dans le système"
                  }
                </p>
                {userRole === 'editor' && !searchQuery && (
                  <Button 
                    onClick={handleAddDonor} 
                    className="bg-gradient-to-r from-primary via-primary to-primary/90 hover:from-primary/90 hover:via-primary/80 hover:to-primary/70 text-primary-foreground shadow-lg hover:shadow-xl border border-primary/20 hover:border-primary/40 transition-all duration-200 font-medium"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Ajouter le premier donateur
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <DonorList
              donors={filteredDonors}
              onEdit={handleEditDonor}
              onViewHistory={handleViewHistory}
              userRole={userRole}
            />
          )}
        </div>
      </main>

      {/* Modals */}
      <AddDonorModal
        open={addDonorOpen}
        onOpenChange={handleAddDonorClose}
        onDataChanged={markDataChanged}
      />

      <EditDonorModal
        open={editDonorOpen}
        onOpenChange={handleEditDonorClose}
        donor={selectedDonor}
        onDataChanged={markDataChanged}
      />

      <ViewHistoryModal
        open={viewHistoryOpen}
        onOpenChange={handleViewHistoryClose}
        donor={selectedDonor}
      />

             {/* Data Refreshing Overlay */}
       {isRefreshing && (
         <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
           <div className="bg-card border border-border rounded-lg p-8 shadow-lg">
             <div className="text-center">
               <Loader2 className="h-8 w-8 text-primary mx-auto mb-4 animate-spin" />
               <div className="text-lg font-medium text-foreground mb-2">Actualisation des données</div>
               <div className="text-sm text-muted-foreground">Mise à jour en cours...</div>
             </div>
           </div>
         </div>
       )}

      {/* Footer with developers credits */}
      <footer className="bg-gradient-to-r from-card/10 to-cream/10 border-t border-border/20 backdrop-blur-sm mt-auto">
        <div className="container mx-auto px-4 sm:px-6 py-3">
          <div className="text-center">
            <p className="text-xs text-muted-foreground/50 hover:text-muted-foreground/80 transition-colors duration-500">
              Développé par Wasiq Shairzad et Nabil Shakoori
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}