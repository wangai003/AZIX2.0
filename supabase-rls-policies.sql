-- Supabase Row Level Security Policies
-- Run this AFTER enabling RLS on all tables in supabase-schema.sql

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE mining_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE mining_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE failed_distributions ENABLE ROW LEVEL SECURITY;

-- ==================== HELPER FUNCTIONS ====================

-- Function to get current user's address from JWT
CREATE OR REPLACE FUNCTION current_user_address()
RETURNS TEXT AS $$
BEGIN
  RETURN auth.jwt() ->> 'sub';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user is authenticated
CREATE OR REPLACE FUNCTION is_authenticated()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN auth.role() = 'authenticated';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==================== USERS POLICIES ====================
-- Users can read all profiles
CREATE POLICY "Users can read all profiles" ON users
  FOR SELECT USING (is_authenticated());

-- Users can insert/update their own profile
CREATE POLICY "Users can manage own profile" ON users
  FOR ALL USING (uid = current_user_address())
  WITH CHECK (uid = current_user_address());

-- ==================== COMMUNITIES POLICIES ====================
-- Authenticated users can read communities
CREATE POLICY "Authenticated users can read communities" ON communities
  FOR SELECT USING (is_authenticated());

-- Authenticated users can create communities
CREATE POLICY "Authenticated users can create communities" ON communities
  FOR INSERT WITH CHECK (is_authenticated() AND owner_id = current_user_address());

-- Community owners can update their communities
CREATE POLICY "Owners can update communities" ON communities
  FOR UPDATE USING (owner_id = current_user_address());

-- ==================== CHANNELS POLICIES ====================
-- Authenticated users can read channels
CREATE POLICY "Authenticated users can read channels" ON channels
  FOR SELECT USING (is_authenticated());

-- Authenticated users can create/update/delete channels (community membership check should be done in app)
CREATE POLICY "Authenticated users can manage channels" ON channels
  FOR ALL USING (is_authenticated());

-- ==================== MESSAGES POLICIES ====================
-- Authenticated users can read messages
CREATE POLICY "Authenticated users can read messages" ON messages
  FOR SELECT USING (is_authenticated());

-- Users can create messages (sender_id must match current user)
CREATE POLICY "Users can create messages" ON messages
  FOR INSERT WITH CHECK (is_authenticated() AND sender_id = (SELECT uid FROM users WHERE address = current_user_address()));

-- Users can update/delete their own messages
CREATE POLICY "Users can update own messages" ON messages
  FOR UPDATE USING (sender_id = (SELECT uid FROM users WHERE address = current_user_address()));

CREATE POLICY "Users can delete own messages" ON messages
  FOR DELETE USING (sender_id = (SELECT uid FROM users WHERE address = current_user_address()));

-- ==================== ARTICLES POLICIES ====================
-- Authenticated users can read articles
CREATE POLICY "Authenticated users can read articles" ON articles
  FOR SELECT USING (is_authenticated());

-- Authenticated users can create articles (author_id must match current user)
CREATE POLICY "Users can create articles" ON articles
  FOR INSERT WITH CHECK (is_authenticated() AND author_id = (SELECT uid FROM users WHERE address = current_user_address()));

-- Authors can update their own articles
CREATE POLICY "Authors can update own articles" ON articles
  FOR UPDATE USING (author_id = (SELECT uid FROM users WHERE address = current_user_address()));

-- ==================== ARTICLE ACCESS POLICIES ====================
-- Users can read their own article access
CREATE POLICY "Users can read own article access" ON article_access
  FOR SELECT USING (user_id = (SELECT uid FROM users WHERE address = current_user_address()));

-- Users can create article access records (for themselves)
CREATE POLICY "Users can create article access" ON article_access
  FOR INSERT WITH CHECK (user_id = (SELECT uid FROM users WHERE address = current_user_address()));

-- ==================== TRANSACTIONS POLICIES ====================
-- Transaction parties can read transactions
CREATE POLICY "Parties can read transactions" ON transactions
  FOR SELECT USING (
    is_authenticated() AND 
    (buyer_id = (SELECT uid FROM users WHERE address = current_user_address()) OR 
     vendor_id = (SELECT uid FROM users WHERE address = current_user_address()))
  );

-- Authenticated users can create transactions
CREATE POLICY "Authenticated users can create transactions" ON transactions
  FOR INSERT WITH CHECK (is_authenticated());

-- Transaction parties can update transactions
CREATE POLICY "Parties can update transactions" ON transactions
  FOR UPDATE USING (
    is_authenticated() AND 
    (buyer_id = (SELECT uid FROM users WHERE address = current_user_address()) OR 
     vendor_id = (SELECT uid FROM users WHERE address = current_user_address()))
  );

-- ==================== DISPUTES POLICIES ====================
-- Authenticated users can read disputes (broad access for transparency)
CREATE POLICY "Authenticated users can read disputes" ON disputes
  FOR SELECT USING (is_authenticated());

-- Transaction parties can create disputes
CREATE POLICY "Parties can create disputes" ON disputes
  FOR INSERT WITH CHECK (
    is_authenticated() AND 
    EXISTS (
      SELECT 1 FROM transactions 
      WHERE id = transaction_id AND 
      (buyer_id = (SELECT uid FROM users WHERE address = current_user_address()) OR 
       vendor_id = (SELECT uid FROM users WHERE address = current_user_address()))
    )
  );

-- Authenticated users can update disputes (admin logic handled in app)
CREATE POLICY "Authenticated users can update disputes" ON disputes
  FOR UPDATE USING (is_authenticated());

-- ==================== VENDORS POLICIES ====================
-- Authenticated users can read vendor profiles
CREATE POLICY "Authenticated users can read vendors" ON vendors
  FOR SELECT USING (is_authenticated());

-- Users can create/update their own vendor profile
CREATE POLICY "Users can manage own vendor profile" ON vendors
  FOR ALL USING (id = (SELECT uid FROM users WHERE address = current_user_address()))
  WITH CHECK (id = (SELECT uid FROM users WHERE address = current_user_address()));

-- ==================== VENDOR SITES POLICIES ====================
-- Vendor owners can manage their sites
CREATE POLICY "Vendors can manage own sites" ON vendor_sites
  FOR ALL USING (
    vendor_id IN (SELECT id FROM vendors WHERE id = (SELECT uid FROM users WHERE address = current_user_address()))
  );

-- ==================== MINING SESSIONS POLICIES ====================
-- Users can read their own mining sessions
CREATE POLICY "Users can read own mining sessions" ON mining_sessions
  FOR SELECT USING (user_id = (SELECT uid FROM users WHERE address = current_user_address()));

-- Users can create their own mining sessions
CREATE POLICY "Users can create mining sessions" ON mining_sessions
  FOR INSERT WITH CHECK (user_id = (SELECT uid FROM users WHERE address = current_user_address()));

-- Users can update their own mining sessions
CREATE POLICY "Users can update own mining sessions" ON mining_sessions
  FOR UPDATE USING (user_id = (SELECT uid FROM users WHERE address = current_user_address()));

-- ==================== MINING TRANSACTIONS POLICIES ====================
-- Users can read their own mining transactions
CREATE POLICY "Users can read own mining transactions" ON mining_transactions
  FOR SELECT USING (user_id = (SELECT uid FROM users WHERE address = current_user_address()));

-- Only server (with service role) can insert mining transactions
-- No INSERT policy for regular users

-- ==================== MILESTONES POLICIES ====================
-- Transaction parties can manage milestones
CREATE POLICY "Transaction parties can manage milestones" ON milestones
  FOR ALL USING (
    transaction_id IN (
      SELECT id FROM transactions 
      WHERE buyer_id = (SELECT uid FROM users WHERE address = current_user_address()) 
         OR vendor_id = (SELECT uid FROM users WHERE address = current_user_address())
    )
  );

-- ==================== CONVERSATIONS POLICIES ====================
-- Users can read conversations they're part of
CREATE POLICY "Users can read own conversations" ON conversations
  FOR SELECT USING (
    is_authenticated() AND 
    (SELECT uid FROM users WHERE address = current_user_address()) = ANY(participants)
  );

-- Users can create conversations where they are a participant
CREATE POLICY "Users can create conversations" ON conversations
  FOR INSERT WITH CHECK (
    is_authenticated() AND 
    (SELECT uid FROM users WHERE address = current_user_address()) = ANY(participants)
  );

-- Users can update their own conversations
CREATE POLICY "Users can update own conversations" ON conversations
  FOR UPDATE USING (
    is_authenticated() AND 
    (SELECT uid FROM users WHERE address = current_user_address()) = ANY(participants)
  );

-- ==================== CONVERSATION MESSAGES POLICIES ====================
-- Conversation participants can read messages
CREATE POLICY "Participants can read conversation messages" ON conversation_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM conversations 
      WHERE id = conversation_id AND 
      (SELECT uid FROM users WHERE address = current_user_address()) = ANY(participants)
    )
  );

-- Conversation participants can send messages
CREATE POLICY "Participants can send messages" ON conversation_messages
  FOR INSERT WITH CHECK (
    is_authenticated() AND 
    sender_id = (SELECT uid FROM users WHERE address = current_user_address()) AND
    EXISTS (
      SELECT 1 FROM conversations 
      WHERE id = conversation_id AND 
      (SELECT uid FROM users WHERE address = current_user_address()) = ANY(participants)
    )
  );

-- ==================== FAILED DISTRIBUTIONS POLICIES ====================
-- Only admins can read failed distributions (server-side)
CREATE POLICY "Admins can read failed distributions" ON failed_distributions
  FOR SELECT USING (is_authenticated() AND (SELECT role FROM users WHERE uid = (SELECT uid FROM users WHERE address = current_user_address())) = 'admin');

-- Server can insert failed distributions (service role bypasses RLS, but policy for completeness)
CREATE POLICY "Server can log failed distributions" ON failed_distributions
  FOR INSERT WITH CHECK (is_authenticated());

-- ==================== REPLICA IDENTITY FOR REPLICATION ====================
-- Enable replication for tables that need real-time updates
ALTER TABLE messages REPLICA IDENTITY FULL;
ALTER TABLE communities REPLICA IDENTITY FULL;
ALTER TABLE channels REPLICA IDENTITY FULL;
ALTER TABLE mining_sessions REPLICA IDENTITY FULL;
ALTER TABLE conversations REPLICA IDENTITY FULL;
ALTER TABLE conversation_messages REPLICA IDENTITY FULL;

-- ==================== COMMENTS ====================
COMMENT ON POLICY "Users can read all profiles" ON users IS 'Allow authenticated users to read any user profile';
COMMENT ON POLICY "Users can manage own profile" ON users IS 'Users can only modify their own profile';
COMMENT ON POLICY "Authenticated users can read communities" ON communities IS 'Any authenticated user can browse communities';
COMMENT ON POLICY "Authenticated users can create communities" ON communities IS 'Authenticated users can create new communities';
COMMENT ON POLICY "Owners can update communities" ON communities IS 'Only community owners can update their community';
