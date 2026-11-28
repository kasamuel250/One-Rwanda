-- One Rwanda Supabase Schema — Smart Nation v2.0 & v3.0
-- Run this in Supabase SQL Editor to safely create missing tables

-- 1. Users (extends Supabase Auth)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  username TEXT UNIQUE,
  mobile TEXT UNIQUE,
  phone TEXT,
  national_id TEXT UNIQUE,
  role TEXT DEFAULT 'citizen',
  approval_status TEXT DEFAULT 'approved',
  status TEXT DEFAULT 'active',
  school_id UUID,
  province TEXT,
  district TEXT,
  sector TEXT,
  cell TEXT,
  village TEXT,
  address JSONB DEFAULT '{}',
  consent_flags INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Citizen Profiles (extended)
CREATE TABLE IF NOT EXISTS public.citizen_profiles (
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
CREATE TABLE IF NOT EXISTS public.wallets (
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
CREATE TABLE IF NOT EXISTS public.transactions (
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
CREATE TABLE IF NOT EXISTS public.micro_loans (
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
CREATE TABLE IF NOT EXISTS public.digital_documents (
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

-- 7. Input Products
CREATE TABLE IF NOT EXISTS public.input_products (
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

-- 8. Harvest Listings
CREATE TABLE IF NOT EXISTS public.harvest_listings (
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

-- 9. Traders
CREATE TABLE IF NOT EXISTS public.traders (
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

-- 10. Market Prices
CREATE TABLE IF NOT EXISTS public.market_prices (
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
CREATE TABLE IF NOT EXISTS public.group_buys (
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
CREATE TABLE IF NOT EXISTS public.logistics_orders (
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
CREATE TABLE IF NOT EXISTS public.job_postings (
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
CREATE TABLE IF NOT EXISTS public.job_applications (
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
CREATE TABLE IF NOT EXISTS public.talent_profiles (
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
CREATE TABLE IF NOT EXISTS public.creative_profiles (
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
CREATE TABLE IF NOT EXISTS public.event_bookings (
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
CREATE TABLE IF NOT EXISTS public.utility_bills (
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
CREATE TABLE IF NOT EXISTS public.transit_routes (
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
CREATE TABLE IF NOT EXISTS public.university_applications (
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

-- 21. Venues (stadiums, arenas, etc.)
CREATE TABLE IF NOT EXISTS public.venues (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT CHECK (type IN ('stadium','arena','theatre','conference_hall','outdoor','other')) DEFAULT 'stadium',
  location TEXT,
  city TEXT DEFAULT 'Kigali',
  capacity INTEGER,
  description TEXT,
  image_url TEXT,
  amenities TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 22. Venue Sections (parts/zones of a venue)
CREATE TABLE IF NOT EXISTS public.venue_sections (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  capacity INTEGER NOT NULL,
  default_price NUMERIC(10,2) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 23. Sporting Events / Matches
CREATE TABLE IF NOT EXISTS public.sporting_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  event_type TEXT CHECK (event_type IN ('football','basketball','volleyball','rugby','tennis','concert','theatre','conference','cultural','other')) DEFAULT 'football',
  description TEXT,
  event_date DATE NOT NULL,
  event_time TIME,
  image_url TEXT,
  status TEXT CHECK (status IN ('upcoming','ongoing','completed','cancelled')) DEFAULT 'upcoming',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 24. Event Ticket Pricing (per section per event)
CREATE TABLE IF NOT EXISTS public.event_ticket_pricing (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID REFERENCES public.sporting_events(id) ON DELETE CASCADE,
  section_id UUID REFERENCES public.venue_sections(id) ON DELETE CASCADE,
  price NUMERIC(10,2) NOT NULL,
  available INTEGER NOT NULL,
  total INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 25. Ticket Bookings
CREATE TABLE IF NOT EXISTS public.ticket_bookings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) NOT NULL,
  event_id UUID REFERENCES public.sporting_events(id) NOT NULL,
  section_id UUID REFERENCES public.venue_sections(id) NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price NUMERIC(10,2) NOT NULL,
  total_amount NUMERIC(10,2) NOT NULL,
  booking_reference TEXT UNIQUE NOT NULL,
  status TEXT CHECK (status IN ('confirmed','cancelled','refunded')) DEFAULT 'confirmed',
  payment_status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 26. Schools Directory
CREATE TABLE IF NOT EXISTS public.schools (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT,
  district TEXT NOT NULL,
  sector TEXT,
  province TEXT NOT NULL,
  type TEXT DEFAULT 'Public',
  category TEXT CHECK (category IN ('academic','tvet')) DEFAULT 'academic',
  combinations TEXT[] DEFAULT '{}',
  trades TEXT,
  students INTEGER DEFAULT 0,
  image TEXT,
  head_teacher_id UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 27. School Applications
CREATE TABLE IF NOT EXISTS public.school_applications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) NOT NULL,
  school_id UUID REFERENCES public.schools(id) NOT NULL,
  school_name TEXT NOT NULL,
  student_name TEXT NOT NULL,
  previous_school TEXT,
  combination TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  notes TEXT,
  status TEXT CHECK (status IN ('pending','approved','rejected')) DEFAULT 'pending',
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 28. Buyer Requests (for trader dashboard)
CREATE TABLE IF NOT EXISTS public.buyer_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  trader_id UUID REFERENCES public.users(id) NOT NULL,
  buyer_name TEXT NOT NULL,
  buyer_email TEXT,
  buyer_phone TEXT,
  product TEXT NOT NULL,
  quantity NUMERIC NOT NULL,
  unit TEXT DEFAULT 'kg',
  budget NUMERIC,
  location TEXT,
  notes TEXT,
  status TEXT CHECK (status IN ('pending','accepted','declined','completed')) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_transactions_user ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created ON public.transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_harvest_listings_province ON public.harvest_listings(province);
CREATE INDEX IF NOT EXISTS idx_harvest_listings_status ON public.harvest_listings(status);
CREATE INDEX IF NOT EXISTS idx_traders_province ON public.traders(province);
CREATE INDEX IF NOT EXISTS idx_market_prices_province ON public.market_prices(province);
CREATE INDEX IF NOT EXISTS idx_market_prices_crop ON public.market_prices(crop);
CREATE INDEX IF NOT EXISTS idx_job_postings_sector ON public.job_postings(sector);
CREATE INDEX IF NOT EXISTS idx_job_postings_status ON public.job_postings(status);
CREATE INDEX IF NOT EXISTS idx_creative_profiles_profession ON public.creative_profiles(profession);
CREATE INDEX IF NOT EXISTS idx_event_bookings_status ON public.event_bookings(status);
CREATE INDEX IF NOT EXISTS idx_utility_bills_user ON public.utility_bills(user_id);
CREATE INDEX IF NOT EXISTS idx_utility_bills_status ON public.utility_bills(status);
CREATE INDEX IF NOT EXISTS idx_digital_documents_user ON public.digital_documents(user_id);
CREATE INDEX IF NOT EXISTS idx_micro_loans_user ON public.micro_loans(user_id);
CREATE INDEX IF NOT EXISTS idx_venues_city ON public.venues(city);
CREATE INDEX IF NOT EXISTS idx_sporting_events_date ON public.sporting_events(event_date);
CREATE INDEX IF NOT EXISTS idx_sporting_events_type ON public.sporting_events(event_type);
CREATE INDEX IF NOT EXISTS idx_sporting_events_venue ON public.sporting_events(venue_id);
CREATE INDEX IF NOT EXISTS idx_event_ticket_pricing_event ON public.event_ticket_pricing(event_id);
CREATE INDEX IF NOT EXISTS idx_ticket_bookings_user ON public.ticket_bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_schools_district ON public.schools(district);
CREATE INDEX IF NOT EXISTS idx_schools_sector ON public.schools(sector);
CREATE INDEX IF NOT EXISTS idx_schools_category ON public.schools(category);
CREATE INDEX IF NOT EXISTS idx_school_applications_school ON public.school_applications(school_id);
CREATE INDEX IF NOT EXISTS idx_school_applications_user ON public.school_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_school_applications_status ON public.school_applications(status);
CREATE INDEX IF NOT EXISTS idx_buyer_requests_trader ON public.buyer_requests(trader_id);
CREATE INDEX IF NOT EXISTS idx_buyer_requests_status ON public.buyer_requests(status);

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
ALTER TABLE public.venues DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.venue_sections DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.sporting_events DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_ticket_pricing DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_bookings DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.schools DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_applications DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.buyer_requests DISABLE ROW LEVEL SECURITY;

-- New tables for v3.0 features

-- 29. Announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 30. Hospitals
CREATE TABLE IF NOT EXISTS public.hospitals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT,
  district TEXT,
  province TEXT,
  type TEXT,
  phone TEXT,
  image TEXT,
  specialties JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 31. Hospital Appointments
CREATE TABLE IF NOT EXISTS public.hospital_appointments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID,
  patient_name TEXT NOT NULL,
  patient_email TEXT,
  patient_phone TEXT,
  hospital_id UUID,
  hospital_name TEXT,
  doctor_id UUID,
  doctor_name TEXT,
  date TEXT NOT NULL,
  time TEXT,
  reason TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 32. Police Stations
CREATE TABLE IF NOT EXISTS public.police_stations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT,
  district TEXT,
  province TEXT,
  phone TEXT,
  image TEXT,
  services JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 33. Police Reports
CREATE TABLE IF NOT EXISTS public.police_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  user_name TEXT NOT NULL,
  user_email TEXT,
  user_phone TEXT,
  incident_type TEXT NOT NULL,
  description TEXT NOT NULL,
  location TEXT,
  date_time TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 34. Chat Messages
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_id UUID NOT NULL,
  sender_name TEXT,
  receiver_id UUID NOT NULL,
  receiver_name TEXT,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 35. Youth Projects
CREATE TABLE IF NOT EXISTS public.youth_projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  organizer TEXT,
  description TEXT,
  category TEXT,
  date TEXT,
  location TEXT,
  image TEXT,
  created_by UUID,
  members INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 36. Youth Members
CREATE TABLE IF NOT EXISTS public.youth_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES public.youth_projects(id) ON DELETE CASCADE,
  user_id UUID,
  user_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, user_id)
);

-- 0) Audit Logs (generic action recorder)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  request_id TEXT,
  actor_user_id UUID,
  action_type TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('success','failed')),
  error_message TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_user_id ON public.audit_logs(actor_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action_type ON public.audit_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON public.audit_logs(target_type, target_id);

-- Function to increment youth members
CREATE OR REPLACE FUNCTION public.increment_youth_members(project_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.youth_projects SET members = members + 1 WHERE id = project_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

ALTER TABLE public.announcements DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospitals DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospital_appointments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.police_stations DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.police_reports DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.youth_projects DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.youth_members DISABLE ROW LEVEL SECURITY;

-- Auto-create public.users & wallet on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, name, email)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'name', NEW.email)
  ON CONFLICT (id) DO NOTHING;
  
  INSERT INTO public.wallets (user_id, balance, currency)
  VALUES (NEW.id, 0, 'RWF')
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if it exists to avoid duplicate errors, then recreate
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ═══════════════════════════════════════════════════════════════
-- v4.0 — Social / Marketplace (Feed, Reels, Messages, Alerts)
-- ═══════════════════════════════════════════════════════════════

-- 37. Social Posts (unified feed: text posts, image posts, video reels)
-- user_id is TEXT to support both Supabase UUIDs and the admin bypass id.
CREATE TABLE IF NOT EXISTS public.social_posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL,
  author_name TEXT,
  author_avatar TEXT,
  author_role TEXT,
  post_type TEXT CHECK (post_type IN ('text','image','reel')) NOT NULL DEFAULT 'text',
  caption TEXT,
  media_data TEXT,
  media_type TEXT,
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  shares_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 38. Post Likes (one like per user per post)
CREATE TABLE IF NOT EXISTS public.social_likes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID REFERENCES public.social_posts(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);

-- 39. Post Comments
CREATE TABLE IF NOT EXISTS public.social_comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID REFERENCES public.social_posts(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  author_name TEXT,
  author_avatar TEXT,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 40. Notifications (likes, comments, messages, follows)
-- user_id = recipient, actor_id = the person who triggered it.
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL,
  actor_id TEXT,
  actor_name TEXT,
  actor_avatar TEXT,
  type TEXT CHECK (type IN ('like','comment','message','follow','share','system')) DEFAULT 'system',
  entity_id TEXT,
  message TEXT,
  link TEXT,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 41. Follows (optional social graph)
CREATE TABLE IF NOT EXISTS public.follows (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  follower_id TEXT NOT NULL,
  following_id TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(follower_id, following_id)
);

-- Indexes for social tables
CREATE INDEX IF NOT EXISTS idx_social_posts_type ON public.social_posts(post_type);
CREATE INDEX IF NOT EXISTS idx_social_posts_created ON public.social_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_social_posts_user ON public.social_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_social_likes_post ON public.social_likes(post_id);
CREATE INDEX IF NOT EXISTS idx_social_likes_user ON public.social_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_social_comments_post ON public.social_comments(post_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON public.notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_follows_follower ON public.follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following ON public.follows(following_id);

-- Disable RLS for demo (matches the rest of the schema)
ALTER TABLE public.social_posts DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_likes DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_comments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows DISABLE ROW LEVEL SECURITY;