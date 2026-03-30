import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { toast } from "@/hooks/use-toast";

export type Donation = Tables<"donations">;
export type DonationInsert = TablesInsert<"donations">;
export type DonationUpdate = TablesUpdate<"donations">;

export function useDonations(donorId?: string) {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch donations (optionally for a specific donor)
  const fetchDonations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      let query = supabase
        .from("donations")
        .select("*")
        .order("donation_date", { ascending: false });

      if (donorId) {
        query = query.eq("donor_id", donorId);
      }

      const { data, error } = await query;

      if (error) throw error;
      setDonations(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch donations");
      toast({
        title: "Erreur",
        description: "Échec de récupération des dons",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [donorId]);

  // Add a new donation
  const addDonation = async (donationData: DonationInsert) => {
    try {
      const { data, error } = await supabase
        .from("donations")
        .insert([donationData])
        .select()
        .single();

      if (error) throw error;
      
      setDonations(prev => [data, ...prev]);
      toast({
        title: "Succès",
        description: "Don ajouté avec succès",
      });
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to add donation";
      setError(message);
      toast({
        title: "Erreur",
        description: message,
        variant: "destructive",
      });
      throw err;
    }
  };

  // Update a donation
  const updateDonation = async (id: string, updates: DonationUpdate) => {
    try {
      const { data, error } = await supabase
        .from("donations")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;

      setDonations(prev => prev.map(donation => 
        donation.id === id ? data : donation
      ));
      toast({
        title: "Succès",
        description: "Don mis à jour avec succès",
      });
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update donation";
      setError(message);
      toast({
        title: "Erreur",
        description: message,
        variant: "destructive",
      });
      throw err;
    }
  };

  // Delete a donation with optional reason for audit
  const deleteDonation = async (id: string, reason?: string) => {
    try {
      // First, get the donation details for audit logging
      const { data: donation, error: fetchError } = await supabase
        .from("donations")
        .select("*")
        .eq("id", id)
        .single();

      if (fetchError) throw fetchError;

      // Log the deletion reason in the donation_history table manually
      if (reason && donation) {
        const { error: historyError } = await supabase
          .from("donation_history")
          .insert([{
            donor_id: donation.donor_id,
            action_type: 'deleted',
            old_values: {
              ...donation,
              deletion_reason: reason
            },
            new_values: null,
            changed_by: (await supabase.auth.getUser()).data.user?.id
          }]);

        if (historyError) {
          console.warn('Failed to log deletion reason:', historyError);
        }
      }

      // Now delete the donation
      const { error } = await supabase
        .from("donations")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setDonations(prev => prev.filter(donation => donation.id !== id));
      toast({
        title: "Succès",
        description: "Don supprimé avec succès",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete donation";
      setError(message);
      toast({
        title: "Erreur",
        description: message,
        variant: "destructive",
      });
      throw err;
    }
  };

  useEffect(() => {
    // Reset state when donorId changes
    if (donorId) {
      setLoading(true);
      setError(null);
    }
    fetchDonations();
  }, [fetchDonations]);

  return {
    donations,
    loading,
    error,
    addDonation,
    updateDonation,
    deleteDonation,
    refetch: fetchDonations,
  };
} 