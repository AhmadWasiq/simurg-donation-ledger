-- Clean up any existing objects first
DROP TABLE IF EXISTS public.donation_history CASCADE;
DROP TABLE IF EXISTS public.donations CASCADE;
DROP TABLE IF EXISTS public.donors CASCADE;
DROP FUNCTION IF EXISTS public.update_donor_total() CASCADE;
DROP FUNCTION IF EXISTS public.track_donor_changes() CASCADE;
DROP FUNCTION IF EXISTS public.track_donor_insert() CASCADE;
DROP FUNCTION IF EXISTS public.track_donor_update() CASCADE;
DROP FUNCTION IF EXISTS public.track_donor_delete() CASCADE;
DROP FUNCTION IF EXISTS public.generate_donor_id() CASCADE;

-- Create function to generate unique donor IDs
CREATE OR REPLACE FUNCTION public.generate_donor_id()
RETURNS TEXT AS $$
DECLARE
  next_id TEXT;
  id_counter INTEGER;
BEGIN
  -- Get the highest existing donor ID number
  SELECT COALESCE(MAX(CAST(SUBSTRING(donor_id FROM 2) AS INTEGER)), 0) + 1
  INTO id_counter
  FROM public.donors
  WHERE donor_id ~ '^D[0-9]+$';
  
  -- Generate the new ID with leading zeros
  next_id := 'D' || LPAD(id_counter::TEXT, 3, '0');
  
  RETURN next_id;
END;
$$ LANGUAGE plpgsql;

-- Create donors table
CREATE TABLE public.donors (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  donor_id TEXT NOT NULL UNIQUE DEFAULT public.generate_donor_id(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  address TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  family_size INTEGER NOT NULL DEFAULT 1,
  total_given DECIMAL(10,2) NOT NULL DEFAULT 0,
  last_donation_date DATE,
  is_modified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- Create donations table for tracking individual donations
CREATE TABLE public.donations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  donor_id UUID NOT NULL REFERENCES public.donors(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  donation_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- Create donation_history table for tracking changes
CREATE TABLE public.donation_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  donor_id UUID NOT NULL REFERENCES public.donors(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL CHECK (action_type IN ('created', 'updated', 'deleted')),
  old_values JSONB,
  new_values JSONB,
  changed_by UUID REFERENCES auth.users(id),
  changed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.donors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donation_history ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for donors
CREATE POLICY "Users can view all donors" 
ON public.donors 
FOR SELECT 
USING (true);

CREATE POLICY "Only editors can insert donors" 
ON public.donors 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'editor'
  )
);

CREATE POLICY "Only editors can update donors" 
ON public.donors 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'editor'
  )
);

CREATE POLICY "Only editors can delete donors" 
ON public.donors 
FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'editor'
  )
);

-- Create RLS policies for donations
CREATE POLICY "Users can view all donations" 
ON public.donations 
FOR SELECT 
USING (true);

CREATE POLICY "Only editors can insert donations" 
ON public.donations 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'editor'
  )
);

CREATE POLICY "Only editors can update donations" 
ON public.donations 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'editor'
  )
);

CREATE POLICY "Only editors can delete donations" 
ON public.donations 
FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'editor'
  )
);

-- Create RLS policies for donation_history
CREATE POLICY "Users can view donation history" 
ON public.donation_history 
FOR SELECT 
USING (true);

CREATE POLICY "Only editors can insert history records" 
ON public.donation_history 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'editor'
  )
);

-- Create function to update donor total_given (only triggered by donation changes)
CREATE OR REPLACE FUNCTION public.update_donor_total()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Adding a donation is normal activity, don't mark as modified
    UPDATE public.donors 
    SET 
      total_given = (
        SELECT COALESCE(SUM(amount), 0) 
        FROM public.donations 
        WHERE donor_id = NEW.donor_id
      ),
      last_donation_date = NEW.donation_date,
      updated_at = now()
    WHERE id = NEW.donor_id;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    -- Updating a donation is normal activity, don't mark as modified
    UPDATE public.donors 
    SET 
      total_given = (
        SELECT COALESCE(SUM(amount), 0) 
        FROM public.donations 
        WHERE donor_id = NEW.donor_id
      ),
      last_donation_date = (
        SELECT MAX(donation_date) 
        FROM public.donations 
        WHERE donor_id = NEW.donor_id
      ),
      updated_at = now()
    WHERE id = NEW.donor_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    -- Deleting a donation is a significant modification, mark as modified
    UPDATE public.donors 
    SET 
      total_given = (
        SELECT COALESCE(SUM(amount), 0) 
        FROM public.donations 
        WHERE donor_id = OLD.donor_id
      ),
      last_donation_date = (
        SELECT MAX(donation_date) 
        FROM public.donations 
        WHERE donor_id = OLD.donor_id
      ),
      is_modified = true,
      updated_at = now()
    WHERE id = OLD.donor_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger functions with proper timing
CREATE OR REPLACE FUNCTION public.track_donor_insert()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.donation_history (donor_id, action_type, new_values, changed_by)
  VALUES (NEW.id, 'created', to_jsonb(NEW), auth.uid());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.track_donor_update()
RETURNS TRIGGER AS $$
BEGIN
  -- Only log significant changes, not automatic updates from donation totals
  IF OLD.first_name != NEW.first_name OR 
     OLD.last_name != NEW.last_name OR 
     OLD.address != NEW.address OR 
     OLD.phone_number != NEW.phone_number OR 
     OLD.family_size != NEW.family_size THEN
    
    INSERT INTO public.donation_history (donor_id, action_type, old_values, new_values, changed_by)
    VALUES (NEW.id, 'updated', to_jsonb(OLD), to_jsonb(NEW), auth.uid());
    
    -- Mark as modified only for manual changes
    NEW.is_modified = true;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.track_donor_delete()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.donation_history (donor_id, action_type, old_values, changed_by)
  VALUES (OLD.id, 'deleted', to_jsonb(OLD), auth.uid());
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Create triggers with proper timing
CREATE TRIGGER update_donor_total_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.donations
  FOR EACH ROW EXECUTE FUNCTION public.update_donor_total();

CREATE TRIGGER track_donor_insert_trigger
  AFTER INSERT ON public.donors
  FOR EACH ROW EXECUTE FUNCTION public.track_donor_insert();

CREATE TRIGGER track_donor_update_trigger
  BEFORE UPDATE ON public.donors
  FOR EACH ROW EXECUTE FUNCTION public.track_donor_update();

CREATE TRIGGER track_donor_delete_trigger
  BEFORE DELETE ON public.donors
  FOR EACH ROW EXECUTE FUNCTION public.track_donor_delete();

CREATE TRIGGER update_donors_updated_at
BEFORE UPDATE ON public.donors
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX idx_donors_donor_id ON public.donors(donor_id);
CREATE INDEX idx_donors_created_by ON public.donors(created_by);
CREATE INDEX idx_donations_donor_id ON public.donations(donor_id);
CREATE INDEX idx_donations_date ON public.donations(donation_date);
CREATE INDEX idx_donation_history_donor_id ON public.donation_history(donor_id);

-- Insert some initial data (converting from mock data)
INSERT INTO public.donors (donor_id, first_name, last_name, address, phone_number, family_size, last_donation_date) VALUES
('D001', 'Ahmad', 'Hassan', '123 Main St, Springfield, IL 62701', '(555) 123-4567', 4, '2024-01-15'),
('D002', 'Fatima', 'Al-Zahra', '456 Oak Ave, Springfield, IL 62702', '(555) 234-5678', 3, '2024-01-10'),
('D003', 'Omar', 'Abdullah', '789 Pine Rd, Springfield, IL 62703', '(555) 345-6789', 5, '2024-01-18'),
('D004', 'Aisha', 'Rahman', '321 Elm St, Springfield, IL 62704', '(555) 456-7890', 2, '2024-01-08');

-- Insert corresponding donations to match the mock total_given amounts
INSERT INTO public.donations (donor_id, amount, donation_date) VALUES
((SELECT id FROM public.donors WHERE donor_id = 'D001'), 2500.00, '2024-01-15'),
((SELECT id FROM public.donors WHERE donor_id = 'D002'), 1800.00, '2024-01-10'),
((SELECT id FROM public.donors WHERE donor_id = 'D003'), 3200.00, '2024-01-18'),
((SELECT id FROM public.donors WHERE donor_id = 'D004'), 950.00, '2024-01-08');

-- Mark D002 as modified to match mock data (manual update after triggers are in place)
UPDATE public.donors SET is_modified = true WHERE donor_id = 'D002'; 