import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/integrations/supabase/types";
import { toast } from "@/hooks/use-toast";

export type DonationHistory = Tables<"donation_history">;

export function useDonationHistory(donorId?: string) {
  const [history, setHistory] = useState<DonationHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch donation history for a specific donor
  const fetchHistory = useCallback(async () => {
    if (!donorId) {
      setHistory([]);
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      const { data, error } = await supabase
        .from("donation_history")
        .select("*")
        .eq("donor_id", donorId)
        .order("changed_at", { ascending: false });

      if (error) throw error;
      setHistory(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch history");
      toast({
        title: "Erreur",
        description: "Échec de récupération de l'historique des dons",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [donorId]);

  useEffect(() => {
    // Reset state when donorId changes
    if (donorId) {
      setLoading(true);
      setError(null);
    }
    fetchHistory();
  }, [fetchHistory]);

  return {
    history,
    loading,
    error,
    refetch: fetchHistory,
  };
} 