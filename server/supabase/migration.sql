-- One Rwanda Supabase Schema — Smart Nation v2.0
-- Run this in Supabase SQL Editor to create all tables

-- 1. Users (extends Supabase Auth)
CREATE TABLE public.users (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  national_id TEXT UNIQUE,
  address JSONB DEFAULT '{}',
  consent_flags INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Citizen Profiles (extended)
CREATE TABLE public.citizen_profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) UNIQUE NOT NULL,
  date_of_birth DATE,
  gender TEXT,
  province TEXT,
  sector TEXT,
  cell TEXT,
  village TEXT,
  coordinates JSONB,
  profile_complete BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Wallets
CREATE TABLE public.wallets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) UNIQUE NOT NULL,
  balance NUMERIC DEFAULT 0 CHECK (balance >= 0),
  currency TEXT DEFAULT 'RWF',
  daily_limit NUMERIC DEFAULT 500000,
  momo_number TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Transactions (enhanced)
CREATE TABLE public.transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) NOT NULL,
  from_wallet UUID REFERENCES public.wallets(id),
  to_wallet UUID REFERENCES public.wallets(id),
  service TEXT NOT NULL,
  type TEXT NOT NULL,
  amount NUMERIC DEFAULT 0,
  fee NUMERIC DEFAULT 0,
  currency TEXT DEFAULT 'RWF',
  status TEXT CHECK (status IN ('pending','completed','failed','reversed')) DEFAULT 'completed',
  details JSONB DEFAULT '{}',
  reference TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Micro Loans
CREATE TABLE public.micro_loans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) NOT NULL,
  amount NUMERIC NOT NULL,
  interest_rate NUMERIC DEFAULT 0.12,
  term_days INTEGER DEFAULT 30,
  purpose TEXT,
  status TEXT CHECK (status IN ('pending','approved','active','repaid','defaulted')) DEFAULT 'pending',
  credit_score SMALLINT,
  guarantor_ids UUID[] DEFAULT '{}',
  disbursed_at TIMESTAMPTZ,
  repaid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Digital Documents / GovTech
CREATE TABLE public.digital_documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) NOT NULL,
  document_type TEXT CHECK (document_type IN ('birth_certificate','marriage_cert','land_title','national_id','other')) NOT NULL,
  status TEXT CHECK (status IN ('draft','submitted','verified','issued','rejected')) DEFAULT 'draft',
  metadata JSONB DEFAULT '{}',
  digital_seal TEXT,
  reference TEXT UNIQUE,
  issued_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Input Products (existing)
CREATE TABLE public.input_products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT CHECK (category IN ('seed','manure','fertilizer','tool','other')) NOT NULL,
  description TEXT,
  price NUMERIC NOT NULL,
  unit TEXT DEFAULT 'kg',
  stock NUMERIC DEFAULT 0,
  supplier TEXT,
  image TEXT,
  available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Harvest Listings (existing)
CREATE TABLE public.harvest_listings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) NOT NULL,
  crop TEXT NOT NULL,
  quantity NUMERIC NOT NULL,
  unit TEXT DEFAULT 'kg',
  price NUMERIC NOT NULL,
  location TEXT NOT NULL,
  province TEXT NOT NULL,
  description TEXT,
  images TEXT[] DEFAULT '{}',
  status TEXT CHECK (status IN ('available','sold','pending')) DEFAULT 'available',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Traders (existing)
CREATE TABLE public.traders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  business TEXT,
  phone TEXT,
  email TEXT,
  location TEXT,
  province TEXT,
  buys TEXT[] DEFAULT '{}',
  verified BOOLEAN DEFAULT false,
  rating NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Market Prices (existing)
CREATE TABLE public.market_prices (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  crop TEXT NOT NULL,
  province TEXT NOT NULL,
  min_price NUMERIC NOT NULL,
  max_price NUMERIC NOT NULL,
  unit TEXT DEFAULT 'kg',
  trend TEXT CHECK (trend IN ('up','down','stable')) DEFAULT 'stable',
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Group Buys (Agri-Chain)
CREATE TABLE public.group_buys (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_name TEXT NOT NULL,
  target_quantity NUMERIC NOT NULL,
  current_quantity NUMERIC DEFAULT 0,
  unit TEXT DEFAULT 'kg',
  base_price NUMERIC NOT NULL,
  discount_tiers JSONB DEFAULT '[]',
  organizer_id UUID REFERENCES public.users(id),
  status TEXT CHECK (status IN ('open','closing','closed','fulfilled')) DEFAULT 'open',
  expires_at TIMESTAMPTZ,
  participants UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Logistics Orders (Agri-Chain)
CREATE TABLE public.logistics_orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) NOT NULL,
  pickup_location TEXT NOT NULL,
  delivery_location TEXT NOT NULL,
  crop_type TEXT,
  quantity NUMERIC,
  unit TEXT DEFAULT 'kg',
  cold_chain BOOLEAN DEFAULT false,
  status TEXT CHECK (status IN ('pending','assigned','picked_up','in_transit','delivered')) DEFAULT 'pending',
  driver_id UUID REFERENCES public.users(id),
  fee NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. Job Postings
CREATE TABLE public.job_postings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) NOT NULL,
  title TEXT NOT NULL,
  sector TEXT NOT NULL,
  company TEXT,
  location TEXT,
  salary TEXT,
  type TEXT DEFAULT 'Full-time',
  description TEXT NOT NULL,
  requirements TEXT,
  status TEXT CHECK (status IN ('open','closed','filled')) DEFAULT 'open',
  applicants INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. Job Applications
CREATE TABLE public.job_applications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  job_id UUID REFERENCES public.job_postings(id) NOT NULL,
  user_id UUID REFERENCES public.users(id) NOT NULL,
  cover_letter TEXT,
  phone TEXT,
  status TEXT CHECK (status IN ('submitted','reviewing','interviewed','offered','hired','rejected')) DEFAULT 'submitted',
  match_score SMALLINT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. Talent Profiles
CREATE TABLE public.talent_profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) UNIQUE NOT NULL,
  skills TEXT[] DEFAULT '{}',
  sector TEXT,
  experience_years NUMERIC DEFAULT 0,
  portfolio_url TEXT,
  certifications JSONB DEFAULT '[]',
  availability TEXT DEFAULT 'immediate',
  expected_salary NUMERIC,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. Creative Professionals
CREATE TABLE public.creative_profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) UNIQUE NOT NULL,
  profession TEXT NOT NULL,
  bio TEXT,
  portfolio_urls TEXT[] DEFAULT '{}',
  equipment_list JSONB DEFAULT '[]',
  base_rate NUMERIC DEFAULT 0,
  location TEXT,
  availability JSONB DEFAULT '{}',
  rating_avg NUMERIC DEFAULT 0,
  verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 17. Event Bookings (Creative Economy)
CREATE TABLE public.event_bookings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  organizer_id UUID REFERENCES public.users(id) NOT NULL,
  creative_id UUID REFERENCES public.creative_profiles(id),
  event_type TEXT,
  event_date DATE,
  venue TEXT,
  budget NUMERIC,
  status TEXT CHECK (status IN ('inquiry','negotiating','confirmed','completed','cancelled')) DEFAULT 'inquiry',
  contract_ref TEXT,
  payment_status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 18. Utility Bills
CREATE TABLE public.utility_bills (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) NOT NULL,
  utility_type TEXT CHECK (utility_type IN ('water','electricity','internet')) NOT NULL,
  provider TEXT NOT NULL,
  account_number TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  due_date DATE,
  status TEXT CHECK (status IN ('unpaid','paid','overdue','disconnected')) DEFAULT 'unpaid',
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 19. Transit Routes
CREATE TABLE public.transit_routes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  route_code TEXT UNIQUE NOT NULL,
  company TEXT,
  start_location TEXT,
  end_location TEXT,
  stops JSONB DEFAULT '[]',
  fare NUMERIC DEFAULT 0,
  schedule JSONB DEFAULT '{}',
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 20. University Applications
CREATE TABLE public.university_applications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) NOT NULL,
  university_id TEXT NOT NULL,
  program TEXT NOT NULL,
  applicant_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  previous_school TEXT,
  previous_grade TEXT,
  national_id TEXT,
  reference TEXT UNIQUE,
  status TEXT DEFAULT 'submitted',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_transactions_user ON public.transactions(user_id);
CREATE INDEX idx_transactions_created ON public.transactions(created_at DESC);
CREATE INDEX idx_harvest_listings_province ON public.harvest_listings(province);
CREATE INDEX idx_harvest_listings_status ON public.harvest_listings(status);
CREATE INDEX idx_traders_province ON public.traders(province);
CREATE INDEX idx_market_prices_province ON public.market_prices(province);
CREATE INDEX idx_market_prices_crop ON public.market_prices(crop);
CREATE INDEX idx_job_postings_sector ON public.job_postings(sector);
CREATE INDEX idx_job_postings_status ON public.job_postings(status);
CREATE INDEX idx_creative_profiles_profession ON public.creative_profiles(profession);
CREATE INDEX idx_event_bookings_status ON public.event_bookings(status);
CREATE INDEX idx_utility_bills_user ON public.utility_bills(user_id);
CREATE INDEX idx_utility_bills_status ON public.utility_bills(status);
CREATE INDEX idx_digital_documents_user ON public.digital_documents(user_id);
CREATE INDEX idx_micro_loans_user ON public.micro_loans(user_id);

-- Disable RLS for demo
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.citizen_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.micro_loans DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.digital_documents DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.input_products DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.harvest_listings DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.traders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_prices DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_buys DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.logistics_orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_postings DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.talent_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.creative_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_bookings DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.utility_bills DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.transit_routes DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.university_applications DISABLE ROW LEVEL SECURITY;

-- Auto-create public.users & wallet on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, name, email)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'name', NEW.email);
  INSERT INTO public.wallets (user_id, balance, currency)
  VALUES (NEW.id, 0, 'RWF');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
