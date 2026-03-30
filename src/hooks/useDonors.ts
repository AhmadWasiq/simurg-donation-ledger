import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { toast } from "@/hooks/use-toast";

export type Donor = Tables<"donors">;
export type DonorInsert = TablesInsert<"donors">;
export type DonorUpdate = TablesUpdate<"donors">;

export function useDonors() {
  const [donors, setDonors] = useState<Donor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch all donors
  const fetchDonors = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("donors")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setDonors(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch donors");
      toast({
        title: "Erreur",
        description: "Échec de récupération des donateurs",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Add a new donor
  const addDonor = async (donorData: DonorInsert) => {
    try {
      const { data, error } = await supabase
        .from("donors")
        .insert([donorData])
        .select()
        .single();

      if (error) throw error;
      
      setDonors(prev => [data, ...prev]);
      toast({
        title: "Succès",
        description: "Donateur ajouté avec succès",
      });
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to add donor";
      setError(message);
      toast({
        title: "Erreur",
        description: message,
        variant: "destructive",
      });
      throw err;
    }
  };

  // Update a donor
  const updateDonor = async (id: string, updates: DonorUpdate) => {
    try {
      const { data, error } = await supabase
        .from("donors")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;

      setDonors(prev => prev.map(donor => 
        donor.id === id ? data : donor
      ));
      toast({
        title: "Succès",
        description: "Donateur mis à jour avec succès",
      });
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update donor";
      setError(message);
      toast({
        title: "Erreur",
        description: message,
        variant: "destructive",
      });
      throw err;
    }
  };

  // Delete a donor
  const deleteDonor = async (id: string) => {
    try {
      const { error } = await supabase
        .from("donors")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setDonors(prev => prev.filter(donor => donor.id !== id));
      toast({
        title: "Succès",
        description: "Donateur supprimé avec succès",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete donor";
      setError(message);
      toast({
        title: "Erreur",
        description: message,
        variant: "destructive",
      });
      throw err;
    }
  };

  // Search donors
  const searchDonors = async (query: string) => {
    try {
      const { data, error } = await supabase
        .from("donors")
        .select("*")
        .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,donor_id.ilike.%${query}%`)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to search donors");
      toast({
        title: "Erreur",
        description: "Échec de recherche des donateurs",
        variant: "destructive",
      });
      return [];
    }
  };

  useEffect(() => {
    fetchDonors();
  }, []);

  return {
    donors,
    loading,
    error,
    addDonor,
    updateDonor,
    deleteDonor,
    searchDonors,
    refetch: fetchDonors,
  };
} 