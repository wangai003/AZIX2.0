-- Supabase Schema for Nexus Wallet (replacing Firebase Firestore)
-- Run this in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==================== USERS ====================
-- (Mining feature removed: mining_sessions and mining_transactions omitted)

-- ==================== MESSAGES (Community) ====================
-- Replaces /communities/{communityId}/channels/{channelId}/messages/{messageId}
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_id TEXT NOT NULL REFERENCES users(uid),
  sender_name TEXT NOT NULL,
  text TEXT NOT NULL,
  timestamp BIGINT DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000,
  channel_id TEXT REFERENCES channels(id) ON DELETE CASCADE,
  receiver_id TEXT REFERENCES users(uid),
  reactions JSONB DEFAULT '{}',
  transaction JSONB
);

-- ==================== ARTICLES ====================
-- Replaces /communities/{communityId}/articles/{articleId}
CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4(),
  author_id TEXT NOT NULL REFERENCES users(uid),
  community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  preview TEXT,
  is_monetized BOOLEAN DEFAULT false,
  price TEXT,
  timestamp BIGINT DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000
);

-- ==================== ARTICLE ACCESS ====================
-- Replaces /articleAccess/{accessId}
CREATE TABLE IF NOT EXISTS article_access (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL REFERENCES users(uid),
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  expires_at BIGINT NOT NULL
);

-- ==================== TRANSACTIONS (TrustLock) ====================
-- Replaces /transactions/{transactionId}
CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4(),
  buyer_id TEXT NOT NULL REFERENCES users(uid),
  vendor_id TEXT NOT NULL REFERENCES users(uid),
  site_id TEXT,
  amount NUMERIC NOT NULL,
  usdc_amount NUMERIC NOT NULL,
  status TEXT CHECK (status IN ('pending', 'locked', 'shipped', 'delivered', 'confirmed', 'released', 'disputed')),
  vendor_type TEXT CHECK (vendor_type IN ('product', 'service')),
  service_sub_type TEXT,
  contract_address TEXT,
  escrow_expiry BIGINT NOT NULL,
  created_at BIGINT DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000,
  released_at BIGINT
);

-- ==================== DISPUTES ====================
-- Replaces /disputes/{disputeId}
CREATE TABLE IF NOT EXISTS disputes (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_id TEXT NOT NULL REFERENCES transactions(id),
  opened_by TEXT CHECK (opened_by IN ('buyer', 'vendor')),
  reason TEXT NOT NULL,
  status TEXT CHECK (status IN ('under_review', 'resolved', 'escalated')),
  ai_recommendation JSONB,
  admin_ruling TEXT,
  ruling_split JSONB,
  created_at BIGINT DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000
);

-- ==================== VENDORS ====================
-- Replaces /vendors/{vendorId}
CREATE TABLE IF NOT EXISTS vendors (
  id TEXT PRIMARY KEY REFERENCES users(uid) ON DELETE CASCADE,
  vendor_type TEXT CHECK (vendor_type IN ('product', 'service')),
  service_categories TEXT[] DEFAULT '{}',
  business_name TEXT,
  kyc_tier INTEGER CHECK (kyc_tier IN (0, 1, 2, 3)),
  is_active BOOLEAN DEFAULT true,
  totp_secret TEXT
);

-- ==================== VENDOR SITES ====================
-- Replaces /vendors/{vendorId}/sites/{siteId}
CREATE TABLE IF NOT EXISTS vendor_sites (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4(),
  vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  platform TEXT CHECK (platform IN ('shopify', 'woocommerce', 'custom')),
  url TEXT NOT NULL,
  api_key_encrypted TEXT NOT NULL,
  webhook_secret TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true
);

-- ==================== MINING SESSIONS ====================
-- Replaces /mining_sessions/{sessionId}
CREATE TABLE IF NOT EXISTS mining_sessions (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL REFERENCES users(uid),
  wallet_address TEXT NOT NULL,
  device_fingerprint TEXT NOT NULL,
  device_info JSONB,
  ip_address TEXT,
  start_time BIGINT NOT NULL,
  end_time BIGINT NOT NULL,
  status TEXT CHECK (status IN ('active', 'completed', 'paid')),
  earned_amount NUMERIC DEFAULT 0,
  paid BOOLEAN DEFAULT false,
  distribution_attempts INTEGER DEFAULT 0,
  created_at BIGINT DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000,
  completed_at BIGINT,
  paid_at BIGINT,
  distribution_failed BOOLEAN DEFAULT false,
  last_distribution_error TEXT,
  last_distribution_attempt BIGINT,
  orphaned BOOLEAN DEFAULT false,
  auto_completed BOOLEAN DEFAULT false
);

-- ==================== MINING TRANSACTIONS ====================
-- Replaces /mining_transactions/{txId}
CREATE TABLE IF NOT EXISTS mining_transactions (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL REFERENCES users(uid),
  session_id TEXT NOT NULL REFERENCES mining_sessions(id),
  tx_hash TEXT NOT NULL UNIQUE,
  amount NUMERIC NOT NULL,
  status TEXT CHECK (status IN ('pending', 'confirmed', 'failed')),
  created_at BIGINT DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000
);

-- ==================== MILESTONES ====================
-- Replaces /transactions/{transactionId}/milestones/{milestoneId}
CREATE TABLE IF NOT EXISTS milestones (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  status TEXT CHECK (status IN ('pending', 'submitted', 'approved', 'released')),
  proof_urls TEXT[] DEFAULT '{}',
  order_index INTEGER NOT NULL
);

-- ==================== CONVERSATIONS (DM) ====================
-- Additional table for direct messages (not in original blueprint but used by DMList)
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4(),
  participants TEXT[] NOT NULL,
  last_message TEXT,
  last_timestamp BIGINT,
  unread_count JSONB DEFAULT '{}',
  created_at BIGINT DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000
);

-- ==================== CONVERSATION MESSAGES ====================
-- Messages for direct messages
CREATE TABLE IF NOT EXISTS conversation_messages (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(uid),
  text TEXT NOT NULL,
  timestamp BIGINT DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000
);

-- ==================== FAILED DISTRIBUTIONS ====================
-- (Mining feature removed: failed_distributions omitted)

-- ==================== INDEXES ====================
-- Mining sessions indexes (from firebase-blueprint.json)
-- (Mining feature removed: mining indexes omitted)

-- Messages indexes
CREATE INDEX IF NOT EXISTS idx_messages_channel ON messages(channel_id);
CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp);

-- Conversations indexes
CREATE INDEX IF NOT EXISTS idx_conversations_participants ON conversations USING GIN(participants);
CREATE INDEX IF NOT EXISTS idx_conversation_messages_conversation ON conversation_messages(conversation_id);

-- Communities indexes
CREATE INDEX IF NOT EXISTS idx_communities_members ON communities USING GIN(members);
CREATE INDEX IF NOT EXISTS idx_communities_owner ON communities(owner_id);

-- Transactions indexes
CREATE INDEX IF NOT EXISTS idx_transactions_buyer ON transactions(buyer_id);
CREATE INDEX IF NOT EXISTS idx_transactions_vendor ON transactions(vendor_id);

-- Users indexes
CREATE INDEX IF NOT EXISTS idx_users_address ON users(address);

-- Article access indexes
CREATE INDEX IF NOT EXISTS idx_article_access_user ON article_access(user_id);
CREATE INDEX IF NOT EXISTS idx_article_access_article ON article_access(article_id);

-- Disputes indexes
CREATE INDEX IF NOT EXISTS idx_disputes_transaction ON disputes(transaction_id);

-- Vendor sites indexes
CREATE INDEX IF NOT EXISTS idx_vendor_sites_vendor ON vendor_sites(vendor_id);

-- ==================== COMMENTS ====================
COMMENT ON TABLE users IS 'User profiles - replaces /users/{userId}';
COMMENT ON TABLE communities IS 'Community groups - replaces /communities/{communityId}';
COMMENT ON TABLE channels IS 'Channels within communities - replaces /communities/{communityId}/channels/{channelId}';
COMMENT ON TABLE messages IS 'Community chat messages - replaces /communities/{communityId}/channels/{channelId}/messages/{messageId}';
COMMENT ON TABLE articles IS 'Community articles - replaces /communities/{communityId}/articles/{articleId}';
COMMENT ON TABLE article_access IS 'Article access records - replaces /articleAccess/{accessId}';
COMMENT ON TABLE transactions IS 'Escrow transactions - replaces /transactions/{transactionId}';
COMMENT ON TABLE disputes IS 'Transaction disputes - replaces /disputes/{disputeId}';
COMMENT ON TABLE vendors IS 'Vendor profiles - replaces /vendors/{vendorId}';
COMMENT ON TABLE vendor_sites IS 'Vendor external sites - replaces /vendors/{vendorId}/sites/{siteId}';
-- (Mining feature removed: mining table comments omitted)
COMMENT ON TABLE milestones IS 'Service payment milestones - replaces /transactions/{transactionId}/milestones/{milestoneId}';
COMMENT ON TABLE conversations IS 'Direct message conversations';
COMMENT ON TABLE conversation_messages IS 'Direct message messages';
COMMENT ON TABLE failed_distributions IS 'Failed mining reward distribution attempts';
