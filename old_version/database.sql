-- ============================================================
-- MaintainIQ — Supabase Database Setup
-- Run this entire file in Supabase SQL Editor
-- Dashboard → SQL Editor → New Query → Paste → Run
-- ============================================================

-- 1. PROFILES TABLE (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'reporter' CHECK (role IN ('admin', 'technician', 'reporter')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. ASSETS TABLE
CREATE TABLE IF NOT EXISTS assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  location TEXT NOT NULL,
  condition TEXT DEFAULT 'Good' CHECK (condition IN ('Good', 'Fair', 'Poor', 'Critical')),
  status TEXT DEFAULT 'Operational' CHECK (status IN (
    'Operational', 'Issue Reported', 'Under Inspection',
    'Under Maintenance', 'Out of Service', 'Retired'
  )),
  description TEXT,
  model TEXT,
  serial_number TEXT,
  last_service_date DATE,
  next_service_date DATE,
  assigned_technician_id UUID REFERENCES profiles(id),
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. ISSUES TABLE
CREATE TABLE IF NOT EXISTS issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_number TEXT UNIQUE NOT NULL,
  asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT,
  priority TEXT DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
  status TEXT DEFAULT 'Reported' CHECK (status IN (
    'Reported', 'Assigned', 'Inspection Started',
    'Maintenance In Progress', 'Waiting for Parts',
    'Resolved', 'Closed', 'Reopened'
  )),
  reporter_name TEXT,
  reporter_contact TEXT,
  assigned_to UUID REFERENCES profiles(id),
  maintenance_notes TEXT,
  parts_used TEXT,
  cost NUMERIC(10,2) DEFAULT 0 CHECK (cost >= 0),
  evidence_url TEXT,
  ai_suggested JSONB,
  ai_edited BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 4. ASSET HISTORY TABLE
CREATE TABLE IF NOT EXISTS asset_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  issue_id UUID REFERENCES issues(id),
  actor_name TEXT NOT NULL,
  action TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE asset_history ENABLE ROW LEVEL SECURITY;

-- Profiles: users see their own
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Allow insert on signup" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Assets: authenticated users can CRUD, public can SELECT safe fields
CREATE POLICY "Authenticated users can view assets" ON assets FOR SELECT USING (true);
CREATE POLICY "Admins can insert assets" ON assets FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Admins can update assets" ON assets FOR UPDATE USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'technician'))
);

-- Issues: public can insert (report), auth users can update
CREATE POLICY "Anyone can report issues" ON issues FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view issues" ON issues FOR SELECT USING (true);
CREATE POLICY "Auth users can update issues" ON issues FOR UPDATE USING (
  auth.uid() IS NOT NULL
);

-- Asset History: anyone can insert, anyone can read
CREATE POLICY "Anyone can view history" ON asset_history FOR SELECT USING (true);
CREATE POLICY "Anyone can insert history" ON asset_history FOR INSERT WITH CHECK (true);

-- ============================================================
-- AUTO-UPDATE updated_at TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER assets_updated_at BEFORE UPDATE ON assets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER issues_updated_at BEFORE UPDATE ON issues
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'reporter')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- SEED: Demo Admin + Technician accounts
-- (Run AFTER you have created them via Auth → Users in Supabase)
-- ============================================================

-- Demo assets (5 pre-loaded)
INSERT INTO assets (asset_code, name, category, location, condition, status, model, description, last_service_date, next_service_date)
VALUES
  ('PROJ-001', 'Classroom Projector 01', 'Electronics', 'Room 201', 'Good', 'Operational', 'Epson EB-X41', 'Ceiling mounted projector for classroom presentations', '2024-11-01', '2025-05-01'),
  ('AC-001', 'Air Conditioner - Lab A', 'HVAC', 'Computer Lab A', 'Fair', 'Operational', 'Haier HSU-12', 'Wall-mounted 1-ton AC unit', '2024-10-15', '2025-04-15'),
  ('ELEV-001', 'Elevator - Block B', 'Mechanical', 'Block B', 'Good', 'Operational', 'Otis Gen2', '6-person passenger elevator', '2024-12-01', '2025-06-01'),
  ('GEN-001', 'Backup Generator', 'Electrical', 'Rooftop', 'Fair', 'Out of Service', 'Cummins C150D5', '150KVA diesel generator', '2024-09-01', '2025-03-01'),
  ('FIRE-001', 'Fire Extinguisher - Floor 1', 'Safety', 'Floor 1 Corridor', 'Good', 'Operational', 'Amerex B500', '5lb ABC dry chemical extinguisher', '2024-11-15', '2025-11-15')
ON CONFLICT (asset_code) DO NOTHING;
