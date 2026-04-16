import { createClient, SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey)

// Type definitions for database
export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          uid: string
          address: string
          display_name: string
          photo_url: string | null
          status: 'online' | 'offline' | 'idle' | null
          last_seen: number | null
          created_at: number
          role?: string | null
        }
        Insert: {
          uid: string
          address: string
          display_name: string
          photo_url?: string | null
          status?: 'online' | 'offline' | 'idle' | null
          last_seen?: number | null
          created_at?: number
          role?: string | null
        }
        Update: {
          uid?: string
          address?: string
          display_name?: string
          photo_url?: string | null
          status?: 'online' | 'offline' | 'idle' | null
          last_seen?: number | null
          created_at?: number
          role?: string | null
        }
      }
      communities: {
        Row: {
          id: string
          name: string
          description: string | null
          icon: string | null
          owner_id: string
          members: string[]
          roles: { admin: string[]; moderator: string[] } | null
          categories: { id: string; name: string; channelIds: string[] }[] | null
          created_at: number
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          icon?: string | null
          owner_id: string
          members?: string[]
          roles?: { admin: string[]; moderator: string[] } | null
          categories?: { id: string; name: string; channelIds: string[] }[] | null
          created_at?: number
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          icon?: string | null
          owner_id?: string
          members?: string[]
          roles?: { admin: string[]; moderator: string[] } | null
          categories?: { id: string; name: string; channelIds: string[] }[] | null
          created_at?: number
        }
      }
      channels: {
        Row: {
          id: string
          community_id: string
          name: string
          type: 'text' | 'voice'
        }
        Insert: {
          id?: string
          community_id: string
          name: string
          type: 'text' | 'voice'
        }
        Update: {
          id?: string
          community_id?: string
          name?: string
          type?: 'text' | 'voice'
        }
      }
      messages: {
        Row: {
          id: string
          sender_id: string
          sender_name: string
          text: string
          timestamp: number
          channel_id: string | null
          receiver_id: string | null
          reactions: Record<string, string[]> | null
          transaction: any | null
        }
        Insert: {
          id?: string
          sender_id: string
          sender_name: string
          text: string
          timestamp?: number
          channel_id?: string | null
          receiver_id?: string | null
          reactions?: Record<string, string[]> | null
          transaction?: any | null
        }
        Update: {
          id?: string
          sender_id?: string
          sender_name?: string
          text?: string
          timestamp?: number
          channel_id?: string | null
          receiver_id?: string | null
          reactions?: Record<string, string[]> | null
          transaction?: any | null
        }
      }
      articles: {
        Row: {
          id: string
          author_id: string
          community_id: string
          title: string
          content: string
          preview: string | null
          is_monetized: boolean
          price: string | null
          timestamp: number
        }
        Insert: {
          id?: string
          author_id: string
          community_id: string
          title: string
          content: string
          preview?: string | null
          is_monetized?: boolean
          price?: string | null
          timestamp?: number
        }
        Update: {
          id?: string
          author_id?: string
          community_id?: string
          title?: string
          content?: string
          preview?: string | null
          is_monetized?: boolean
          price?: string | null
          timestamp?: number
        }
      }
      article_access: {
        Row: {
          id: string
          user_id: string
          article_id: string
          expires_at: number
        }
        Insert: {
          id?: string
          user_id: string
          article_id: string
          expires_at: number
        }
        Update: {
          id?: string
          user_id?: string
          article_id?: string
          expires_at?: number
        }
      }
      transactions: {
        Row: {
          id: string
          buyer_id: string
          vendor_id: string
          site_id: string | null
          amount: number
          usdc_amount: number
          status: 'pending' | 'locked' | 'shipped' | 'delivered' | 'confirmed' | 'released' | 'disputed'
          vendor_type: 'product' | 'service'
          service_sub_type: string | null
          contract_address: string
          escrow_expiry: number
          created_at: number
          released_at: number | null
        }
        Insert: {
          id?: string
          buyer_id: string
          vendor_id: string
          site_id?: string | null
          amount: number
          usdc_amount: number
          status: 'pending' | 'locked' | 'shipped' | 'delivered' | 'confirmed' | 'released' | 'disputed'
          vendor_type: 'product' | 'service'
          service_sub_type?: string | null
          contract_address: string
          escrow_expiry: number
          created_at?: number
          released_at?: number | null
        }
        Update: {
          id?: string
          buyer_id?: string
          vendor_id?: string
          site_id?: string | null
          amount?: number
          usdc_amount?: number
          status?: 'pending' | 'locked' | 'shipped' | 'delivered' | 'confirmed' | 'released' | 'disputed'
          vendor_type?: 'product' | 'service'
          service_sub_type?: string | null
          contract_address?: string
          escrow_expiry?: number
          created_at?: number
          released_at?: number | null
        }
      }
      disputes: {
        Row: {
          id: string
          transaction_id: string
          opened_by: 'buyer' | 'vendor'
          reason: string
          status: 'under_review' | 'resolved' | 'escalated'
          ai_recommendation: any | null
          admin_ruling: string | null
          ruling_split: any | null
          created_at: number
        }
        Insert: {
          id?: string
          transaction_id: string
          opened_by: 'buyer' | 'vendor'
          reason: string
          status: 'under_review' | 'resolved' | 'escalated'
          ai_recommendation?: any | null
          admin_ruling?: string | null
          ruling_split?: any | null
          created_at?: number
        }
        Update: {
          id?: string
          transaction_id?: string
          opened_by?: 'buyer' | 'vendor'
          reason?: string
          status?: 'under_review' | 'resolved' | 'escalated'
          ai_recommendation?: any | null
          admin_ruling?: string | null
          ruling_split?: any | null
          created_at?: number
        }
      }
      vendors: {
        Row: {
          id: string
          vendor_type: 'product' | 'service'
          service_categories: string[] | null
          business_name: string | null
          kyc_tier: 0 | 1 | 2 | 3
          is_active: boolean
          totp_secret: string | null
        }
        Insert: {
          id?: string
          vendor_type: 'product' | 'service'
          service_categories?: string[] | null
          business_name?: string | null
          kyc_tier: 0 | 1 | 2 | 3
          is_active?: boolean
          totp_secret?: string | null
        }
        Update: {
          id?: string
          vendor_type?: 'product' | 'service'
          service_categories?: string[] | null
          business_name?: string | null
          kyc_tier?: 0 | 1 | 2 | 3
          is_active?: boolean
          totp_secret?: string | null
        }
      }
      vendor_sites: {
        Row: {
          id: string
          vendor_id: string
          platform: 'shopify' | 'woocommerce' | 'custom'
          url: string
          api_key_encrypted: string
          webhook_secret: string
          is_active: boolean
        }
        Insert: {
          id?: string
          vendor_id: string
          platform: 'shopify' | 'woocommerce' | 'custom'
          url: string
          api_key_encrypted: string
          webhook_secret: string
          is_active?: boolean
        }
        Update: {
          id?: string
          vendor_id?: string
          platform?: 'shopify' | 'woocommerce' | 'custom'
          url?: string
          api_key_encrypted?: string
          webhook_secret?: string
          is_active?: boolean
        }
      }
      milestones: {
        Row: {
          id: string
          transaction_id: string
          title: string
          amount: number
          status: 'pending' | 'submitted' | 'approved' | 'released'
          proof_urls: string[]
          order_index: number
        }
        Insert: {
          id?: string
          transaction_id: string
          title: string
          amount: number
          status?: 'pending' | 'submitted' | 'approved' | 'released'
          proof_urls?: string[]
          order_index: number
        }
        Update: {
          id?: string
          transaction_id?: string
          title?: string
          amount?: number
          status?: 'pending' | 'submitted' | 'approved' | 'released'
          proof_urls?: string[]
          order_index?: number
        }
      }
    }
  }
}
