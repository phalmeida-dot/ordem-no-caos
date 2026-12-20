export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      agent_jobs: {
        Row: {
          agent: string
          attempts: number
          created_at: string
          error: string | null
          id: string
          idempotency_key: string
          kind: string
          payload: Json
          result: Json | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          agent: string
          attempts?: number
          created_at?: string
          error?: string | null
          id?: string
          idempotency_key: string
          kind: string
          payload?: Json
          result?: Json | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          agent?: string
          attempts?: number
          created_at?: string
          error?: string | null
          id?: string
          idempotency_key?: string
          kind?: string
          payload?: Json
          result?: Json | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_config: {
        Row: {
          key: string
          notes: string | null
          updated_at: string
          value: number
        }
        Insert: {
          key: string
          notes?: string | null
          updated_at?: string
          value: number
        }
        Update: {
          key?: string
          notes?: string | null
          updated_at?: string
          value?: number
        }
        Relationships: []
      }
      ai_pricing: {
        Row: {
          id: string
          input_usd_per_million: number
          model: string
          notes: string | null
          output_usd_per_million: number
          updated_at: string
        }
        Insert: {
          id?: string
          input_usd_per_million?: number
          model: string
          notes?: string | null
          output_usd_per_million?: number
          updated_at?: string
        }
        Update: {
          id?: string
          input_usd_per_million?: number
          model?: string
          notes?: string | null
          output_usd_per_million?: number
          updated_at?: string
        }
        Relationships: []
      }
      ai_quota_topups: {
        Row: {
          created_at: string
          credit_brl: number
          id: string
          mp_payment_id: string | null
          paid_brl: number
          reference_month: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          credit_brl?: number
          id?: string
          mp_payment_id?: string | null
          paid_brl?: number
          reference_month: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credit_brl?: number
          id?: string
          mp_payment_id?: string | null
          paid_brl?: number
          reference_month?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_usage: {
        Row: {
          cost_brl: number
          cost_usd: number
          created_at: string
          function_name: string
          id: string
          input_tokens: number
          model: string
          output_tokens: number
          user_id: string
        }
        Insert: {
          cost_brl?: number
          cost_usd?: number
          created_at?: string
          function_name: string
          id?: string
          input_tokens?: number
          model: string
          output_tokens?: number
          user_id: string
        }
        Update: {
          cost_brl?: number
          cost_usd?: number
          created_at?: string
          function_name?: string
          id?: string
          input_tokens?: number
          model?: string
          output_tokens?: number
          user_id?: string
        }
        Relationships: []
      }
      analysis_images: {
        Row: {
          analysis_run_id: string | null
          created_at: string | null
          id: string
          image_kind: string | null
          storage_path: string
        }
        Insert: {
          analysis_run_id?: string | null
          created_at?: string | null
          id?: string
          image_kind?: string | null
          storage_path: string
        }
        Update: {
          analysis_run_id?: string | null
          created_at?: string | null
          id?: string
          image_kind?: string | null
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "analysis_images_analysis_run_id_fkey"
            columns: ["analysis_run_id"]
            isOneToOne: false
            referencedRelation: "analysis_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      analysis_runs: {
        Row: {
          confidence: number | null
          created_at: string | null
          extracted_payload: Json | null
          final_summary: Json | null
          id: string
          product_id: string | null
          raw_ocr_text: string | null
          recommendation_text: string | null
          source_type: string | null
          status: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          confidence?: number | null
          created_at?: string | null
          extracted_payload?: Json | null
          final_summary?: Json | null
          id?: string
          product_id?: string | null
          raw_ocr_text?: string | null
          recommendation_text?: string | null
          source_type?: string | null
          status?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          confidence?: number | null
          created_at?: string | null
          extracted_payload?: Json | null
          final_summary?: Json | null
          id?: string
          product_id?: string | null
          raw_ocr_text?: string | null
          recommendation_text?: string | null
          source_type?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "analysis_runs_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products_master"
            referencedColumns: ["id"]
          },
        ]
      }
      app_config: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      assets: {
        Row: {
          created_at: string
          estimated_value_brl: number
          id: string
          member_id: string | null
          name: string
          notes: string | null
          purchase_date: string | null
          purchase_value_brl: number | null
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          estimated_value_brl?: number
          id?: string
          member_id?: string | null
          name: string
          notes?: string | null
          purchase_date?: string | null
          purchase_value_brl?: number | null
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          estimated_value_brl?: number
          id?: string
          member_id?: string | null
          name?: string
          notes?: string | null
          purchase_date?: string | null
          purchase_value_brl?: number | null
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assets_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          after: Json | null
          before: Json | null
          created_at: string
          entity: string
          entity_id: string | null
          hash: string
          id: number
          metadata: Json
          prev_hash: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity: string
          entity_id?: string | null
          hash: string
          id?: never
          metadata?: Json
          prev_hash: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity?: string
          entity_id?: string | null
          hash?: string
          id?: never
          metadata?: Json
          prev_hash?: string
        }
        Relationships: []
      }
      auto_comparisons: {
        Row: {
          analysis_markdown: string | null
          created_at: string | null
          id: string
          user_id: string
          vehicles: Json | null
          winner: string | null
        }
        Insert: {
          analysis_markdown?: string | null
          created_at?: string | null
          id?: string
          user_id: string
          vehicles?: Json | null
          winner?: string | null
        }
        Update: {
          analysis_markdown?: string | null
          created_at?: string | null
          id?: string
          user_id?: string
          vehicles?: Json | null
          winner?: string | null
        }
        Relationships: []
      }
      auto_favorites: {
        Row: {
          brand: string
          brand_code: string | null
          created_at: string | null
          fipe_code: string | null
          fipe_price: number | null
          fuel: string | null
          id: string
          model: string
          model_code: string | null
          notes: string | null
          user_id: string
          year_code: string | null
          year_label: string | null
        }
        Insert: {
          brand: string
          brand_code?: string | null
          created_at?: string | null
          fipe_code?: string | null
          fipe_price?: number | null
          fuel?: string | null
          id?: string
          model: string
          model_code?: string | null
          notes?: string | null
          user_id: string
          year_code?: string | null
          year_label?: string | null
        }
        Update: {
          brand?: string
          brand_code?: string | null
          created_at?: string | null
          fipe_code?: string | null
          fipe_price?: number | null
          fuel?: string | null
          id?: string
          model?: string
          model_code?: string | null
          notes?: string | null
          user_id?: string
          year_code?: string | null
          year_label?: string | null
        }
        Relationships: []
      }
      auto_profiles: {
        Row: {
          city: string | null
          created_at: string | null
          current_vehicle: Json | null
          id: string
          preferences: Json | null
          state: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          city?: string | null
          created_at?: string | null
          current_vehicle?: Json | null
          id?: string
          preferences?: Json | null
          state?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          city?: string | null
          created_at?: string | null
          current_vehicle?: Json | null
          id?: string
          preferences?: Json | null
          state?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      bank_accounts: {
        Row: {
          account_number: string | null
          account_type: string
          active: boolean
          agency: string | null
          bank_name: string | null
          color: string | null
          created_at: string
          currency: string
          current_balance: number
          icon: string | null
          id: string
          initial_balance: number
          name: string
          notes: string | null
          pix_key: string | null
          pix_key_type: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          account_number?: string | null
          account_type?: string
          active?: boolean
          agency?: string | null
          bank_name?: string | null
          color?: string | null
          created_at?: string
          currency?: string
          current_balance?: number
          icon?: string | null
          id?: string
          initial_balance?: number
          name: string
          notes?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          account_number?: string | null
          account_type?: string
          active?: boolean
          agency?: string | null
          bank_name?: string | null
          color?: string | null
          created_at?: string
          currency?: string
          current_balance?: number
          icon?: string | null
          id?: string
          initial_balance?: number
          name?: string
          notes?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bills_checklist: {
        Row: {
          amount: number
          bank_account_id: string | null
          category: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          notes: string | null
          paid_at: string | null
          recurring: boolean
          status: string
          title: string
          transaction_id: string | null
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          bank_account_id?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          paid_at?: string | null
          recurring?: boolean
          status?: string
          title: string
          transaction_id?: string | null
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          bank_account_id?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          paid_at?: string | null
          recurring?: boolean
          status?: string
          title?: string
          transaction_id?: string | null
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bills_checklist_bank_account_id_fkey"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bills_checklist_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      card_invoices: {
        Row: {
          bank: string | null
          card_brand: string | null
          created_at: string
          due_date: string | null
          file_name: string
          file_url: string | null
          id: string
          reference_month: number
          reference_year: number
          status: string
          total_amount: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          bank?: string | null
          card_brand?: string | null
          created_at?: string
          due_date?: string | null
          file_name: string
          file_url?: string | null
          id?: string
          reference_month: number
          reference_year: number
          status?: string
          total_amount?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          bank?: string | null
          card_brand?: string | null
          created_at?: string
          due_date?: string | null
          file_name?: string
          file_url?: string | null
          id?: string
          reference_month?: number
          reference_year?: number
          status?: string
          total_amount?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          icon: string | null
          id: string
          name: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          icon?: string | null
          id?: string
          name: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          icon?: string | null
          id?: string
          name?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      comparison_snapshots: {
        Row: {
          analysis_run_id: string | null
          created_at: string | null
          id: string
          product_id: string | null
          snapshot: Json
        }
        Insert: {
          analysis_run_id?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          snapshot: Json
        }
        Update: {
          analysis_run_id?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          snapshot?: Json
        }
        Relationships: [
          {
            foreignKeyName: "comparison_snapshots_analysis_run_id_fkey"
            columns: ["analysis_run_id"]
            isOneToOne: false
            referencedRelation: "analysis_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comparison_snapshots_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products_master"
            referencedColumns: ["id"]
          },
        ]
      }
      competitor_matches: {
        Row: {
          analysis_run_id: string | null
          competitor_product_id: string | null
          created_at: string | null
          id: string
          reason: Json | null
          reference_product_id: string | null
          similarity_score: number | null
        }
        Insert: {
          analysis_run_id?: string | null
          competitor_product_id?: string | null
          created_at?: string | null
          id?: string
          reason?: Json | null
          reference_product_id?: string | null
          similarity_score?: number | null
        }
        Update: {
          analysis_run_id?: string | null
          competitor_product_id?: string | null
          created_at?: string | null
          id?: string
          reason?: Json | null
          reference_product_id?: string | null
          similarity_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "competitor_matches_analysis_run_id_fkey"
            columns: ["analysis_run_id"]
            isOneToOne: false
            referencedRelation: "analysis_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitor_matches_competitor_product_id_fkey"
            columns: ["competitor_product_id"]
            isOneToOne: false
            referencedRelation: "products_master"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitor_matches_reference_product_id_fkey"
            columns: ["reference_product_id"]
            isOneToOne: false
            referencedRelation: "products_master"
            referencedColumns: ["id"]
          },
        ]
      }
      conselho_conversations: {
        Row: {
          created_at: string
          id: string
          messages: Json
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          messages?: Json
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          messages?: Json
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      conselho_episodes: {
        Row: {
          created_at: string
          dominio: string | null
          id: string
          modo: string | null
          resumo: string
          tema: string
          tokens_usados: number | null
          user_id: string
        }
        Insert: {
          created_at?: string
          dominio?: string | null
          id?: string
          modo?: string | null
          resumo: string
          tema: string
          tokens_usados?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          dominio?: string | null
          id?: string
          modo?: string | null
          resumo?: string
          tema?: string
          tokens_usados?: number | null
          user_id?: string
        }
        Relationships: []
      }
      daily_liquidity_signals: {
        Row: {
          btc_etf_flow_usd: number | null
          btc_funding_rate: number | null
          btc_price_usd: number | null
          btc_signal: string | null
          btc_vol_30d: number | null
          confidence: number | null
          created_at: string
          credit_stress_score: number | null
          date: string
          debt_to_liquidity_ratio: number | null
          dxy: number | null
          geopolitical_risk_score: number | null
          global_liquidity_index: number | null
          gls_30d_change: number | null
          gls_90d_change: number | null
          gold_etf_flow_usd: number | null
          gold_price_usd: number | null
          id: string
          liquidity_regime: string | null
          macro_risk_regime: string | null
          monetary_easing_score: number | null
          move_index: number | null
          news_categories: string[] | null
          news_headlines: string[] | null
          news_urls: string[] | null
          notes: Json | null
          usd_signal: string | null
          user_id: string
          ust10y_yield: number | null
          vix: number | null
        }
        Insert: {
          btc_etf_flow_usd?: number | null
          btc_funding_rate?: number | null
          btc_price_usd?: number | null
          btc_signal?: string | null
          btc_vol_30d?: number | null
          confidence?: number | null
          created_at?: string
          credit_stress_score?: number | null
          date?: string
          debt_to_liquidity_ratio?: number | null
          dxy?: number | null
          geopolitical_risk_score?: number | null
          global_liquidity_index?: number | null
          gls_30d_change?: number | null
          gls_90d_change?: number | null
          gold_etf_flow_usd?: number | null
          gold_price_usd?: number | null
          id?: string
          liquidity_regime?: string | null
          macro_risk_regime?: string | null
          monetary_easing_score?: number | null
          move_index?: number | null
          news_categories?: string[] | null
          news_headlines?: string[] | null
          news_urls?: string[] | null
          notes?: Json | null
          usd_signal?: string | null
          user_id: string
          ust10y_yield?: number | null
          vix?: number | null
        }
        Update: {
          btc_etf_flow_usd?: number | null
          btc_funding_rate?: number | null
          btc_price_usd?: number | null
          btc_signal?: string | null
          btc_vol_30d?: number | null
          confidence?: number | null
          created_at?: string
          credit_stress_score?: number | null
          date?: string
          debt_to_liquidity_ratio?: number | null
          dxy?: number | null
          geopolitical_risk_score?: number | null
          global_liquidity_index?: number | null
          gls_30d_change?: number | null
          gls_90d_change?: number | null
          gold_etf_flow_usd?: number | null
          gold_price_usd?: number | null
          id?: string
          liquidity_regime?: string | null
          macro_risk_regime?: string | null
          monetary_easing_score?: number | null
          move_index?: number | null
          news_categories?: string[] | null
          news_headlines?: string[] | null
          news_urls?: string[] | null
          notes?: Json | null
          usd_signal?: string | null
          user_id?: string
          ust10y_yield?: number | null
          vix?: number | null
        }
        Relationships: []
      }
      decision_events: {
        Row: {
          created_at: string
          decision_id: string
          event_type: string
          id: string
          payload: Json
          user_id: string
        }
        Insert: {
          created_at?: string
          decision_id: string
          event_type: string
          id?: string
          payload?: Json
          user_id: string
        }
        Update: {
          created_at?: string
          decision_id?: string
          event_type?: string
          id?: string
          payload?: Json
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "decision_events_decision_id_fkey"
            columns: ["decision_id"]
            isOneToOne: false
            referencedRelation: "decisions"
            referencedColumns: ["id"]
          },
        ]
      }
      decisions: {
        Row: {
          alternatives: Json
          chosen_alternative: string | null
          created_at: string
          criteria: Json
          decided_at: string | null
          decision_type: string
          horizon: string | null
          hypotheses: Json
          id: string
          justification: string | null
          linked_demand_id: string | null
          linked_transaction_id: string | null
          objective: string | null
          purchase_decision_id: string | null
          sources: Json
          status: string
          title: string
          updated_at: string
          user_id: string
          version: number
        }
        Insert: {
          alternatives?: Json
          chosen_alternative?: string | null
          created_at?: string
          criteria?: Json
          decided_at?: string | null
          decision_type?: string
          horizon?: string | null
          hypotheses?: Json
          id?: string
          justification?: string | null
          linked_demand_id?: string | null
          linked_transaction_id?: string | null
          objective?: string | null
          purchase_decision_id?: string | null
          sources?: Json
          status?: string
          title: string
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          alternatives?: Json
          chosen_alternative?: string | null
          created_at?: string
          criteria?: Json
          decided_at?: string | null
          decision_type?: string
          horizon?: string | null
          hypotheses?: Json
          id?: string
          justification?: string | null
          linked_demand_id?: string | null
          linked_transaction_id?: string | null
          objective?: string | null
          purchase_decision_id?: string | null
          sources?: Json
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      demand_attachments: {
        Row: {
          created_at: string
          demand_id: string
          file_name: string
          file_path: string
          file_type: string | null
          id: string
          link_url: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          demand_id: string
          file_name: string
          file_path: string
          file_type?: string | null
          id?: string
          link_url?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          demand_id?: string
          file_name?: string
          file_path?: string
          file_type?: string | null
          id?: string
          link_url?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "demand_attachments_demand_id_fkey"
            columns: ["demand_id"]
            isOneToOne: false
            referencedRelation: "demands"
            referencedColumns: ["id"]
          },
        ]
      }
      demands: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          priority: string
          priority_order: number
          process_number: string | null
          scheduled_end: string | null
          scheduled_start: string | null
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          priority?: string
          priority_order?: number
          process_number?: string | null
          scheduled_end?: string | null
          scheduled_start?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          priority?: string
          priority_order?: number
          process_number?: string | null
          scheduled_end?: string | null
          scheduled_start?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      destinations_info: {
        Row: {
          avg_daily_cost_brl: number | null
          city_name: string
          country: string | null
          highlights: string[] | null
          iata: string
          id: string
          leisure_score: number | null
          restaurant_score: number | null
          security_score: number | null
          transport_score: number | null
          updated_at: string
        }
        Insert: {
          avg_daily_cost_brl?: number | null
          city_name: string
          country?: string | null
          highlights?: string[] | null
          iata: string
          id?: string
          leisure_score?: number | null
          restaurant_score?: number | null
          security_score?: number | null
          transport_score?: number | null
          updated_at?: string
        }
        Update: {
          avg_daily_cost_brl?: number | null
          city_name?: string
          country?: string | null
          highlights?: string[] | null
          iata?: string
          id?: string
          leisure_score?: number | null
          restaurant_score?: number | null
          security_score?: number | null
          transport_score?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      dividends: {
        Row: {
          amount: number
          created_at: string
          date: string
          id: string
          investment_id: string | null
          type: string
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          date?: string
          id?: string
          investment_id?: string | null
          type?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          id?: string
          investment_id?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dividends_investment_id_fkey"
            columns: ["investment_id"]
            isOneToOne: false
            referencedRelation: "investments"
            referencedColumns: ["id"]
          },
        ]
      }
      elbah_snapshots: {
        Row: {
          assets_brl: number | null
          assets_usd: number | null
          created_at: string
          date: string
          id: string
          incomes_brl: number | null
          incomes_usd: number | null
          liabilities_brl: number | null
          liabilities_usd: number | null
          notes: string | null
          user_id: string
        }
        Insert: {
          assets_brl?: number | null
          assets_usd?: number | null
          created_at?: string
          date?: string
          id?: string
          incomes_brl?: number | null
          incomes_usd?: number | null
          liabilities_brl?: number | null
          liabilities_usd?: number | null
          notes?: string | null
          user_id: string
        }
        Update: {
          assets_brl?: number | null
          assets_usd?: number | null
          created_at?: string
          date?: string
          id?: string
          incomes_brl?: number | null
          incomes_usd?: number | null
          liabilities_brl?: number | null
          liabilities_usd?: number | null
          notes?: string | null
          user_id?: string
        }
        Relationships: []
      }
      electronics_chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          role?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      electronics_prices: {
        Row: {
          category: string | null
          fetched_at: string
          id: string
          price_brl: number | null
          product_name: string
          score_value: number | null
          shipping_brl: number | null
          store_name: string | null
          store_url: string | null
          user_id: string
        }
        Insert: {
          category?: string | null
          fetched_at?: string
          id?: string
          price_brl?: number | null
          product_name: string
          score_value?: number | null
          shipping_brl?: number | null
          store_name?: string | null
          store_url?: string | null
          user_id: string
        }
        Update: {
          category?: string | null
          fetched_at?: string
          id?: string
          price_brl?: number | null
          product_name?: string
          score_value?: number | null
          shipping_brl?: number | null
          store_name?: string | null
          store_url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      electronics_profiles: {
        Row: {
          cep: string | null
          city: string | null
          created_at: string
          id: string
          state: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          cep?: string | null
          city?: string | null
          created_at?: string
          id?: string
          state?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cep?: string | null
          city?: string | null
          created_at?: string
          id?: string
          state?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      electronics_recommendations: {
        Row: {
          category: string
          created_at: string
          id: string
          need_score: number | null
          reason_ai: string | null
          top_products: Json | null
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          id?: string
          need_score?: number | null
          reason_ai?: string | null
          top_products?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          need_score?: number | null
          reason_ai?: string | null
          top_products?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      electronics_yt_reviews: {
        Row: {
          ai_summary: string | null
          channel_name: string | null
          created_at: string
          id: string
          product_name: string
          thumbnail_url: string | null
          title: string | null
          user_id: string
          video_id: string
          views_count: number | null
        }
        Insert: {
          ai_summary?: string | null
          channel_name?: string | null
          created_at?: string
          id?: string
          product_name: string
          thumbnail_url?: string | null
          title?: string | null
          user_id: string
          video_id: string
          views_count?: number | null
        }
        Update: {
          ai_summary?: string | null
          channel_name?: string | null
          created_at?: string
          id?: string
          product_name?: string
          thumbnail_url?: string | null
          title?: string | null
          user_id?: string
          video_id?: string
          views_count?: number | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      family_members: {
        Row: {
          country: string | null
          created_at: string
          employment_type: string | null
          id: string
          monthly_income_brl: number | null
          name: string
          relationship: string | null
          user_id: string
        }
        Insert: {
          country?: string | null
          created_at?: string
          employment_type?: string | null
          id?: string
          monthly_income_brl?: number | null
          name: string
          relationship?: string | null
          user_id: string
        }
        Update: {
          country?: string | null
          created_at?: string
          employment_type?: string | null
          id?: string
          monthly_income_brl?: number | null
          name?: string
          relationship?: string | null
          user_id?: string
        }
        Relationships: []
      }
      feature_access: {
        Row: {
          feature_key: string
          feature_label: string
          guest_allowed: boolean
          id: string
          module_key: string
          updated_at: string
        }
        Insert: {
          feature_key: string
          feature_label: string
          guest_allowed?: boolean
          id?: string
          module_key: string
          updated_at?: string
        }
        Update: {
          feature_key?: string
          feature_label?: string
          guest_allowed?: boolean
          id?: string
          module_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      featured_content: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          sort_order: number
          thumbnail_url: string | null
          title: string
          type: string
          updated_at: string
          url: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          sort_order?: number
          thumbnail_url?: string | null
          title: string
          type: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          sort_order?: number
          thumbnail_url?: string | null
          title?: string
          type?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      finance_documents: {
        Row: {
          amount: number | null
          created_at: string
          description: string | null
          doc_type: string
          due_date: string | null
          file_name: string | null
          file_size: number | null
          id: string
          linked_bill_id: string | null
          mime_type: string | null
          notes: string | null
          status: string
          storage_path: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number | null
          created_at?: string
          description?: string | null
          doc_type?: string
          due_date?: string | null
          file_name?: string | null
          file_size?: number | null
          id?: string
          linked_bill_id?: string | null
          mime_type?: string | null
          notes?: string | null
          status?: string
          storage_path: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number | null
          created_at?: string
          description?: string | null
          doc_type?: string
          due_date?: string | null
          file_name?: string | null
          file_size?: number | null
          id?: string
          linked_bill_id?: string | null
          mime_type?: string | null
          notes?: string | null
          status?: string
          storage_path?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_documents_linked_bill_id_fkey"
            columns: ["linked_bill_id"]
            isOneToOne: false
            referencedRelation: "bills_checklist"
            referencedColumns: ["id"]
          },
        ]
      }
      flight_tracking: {
        Row: {
          altitude_ft: number | null
          delay_minutes: number | null
          destination: string | null
          eta: string | null
          flight_number: string
          gate: string | null
          id: string
          last_updated: string
          latitude: number | null
          longitude: number | null
          origin: string | null
          speed_knots: number | null
          status: string | null
          user_id: string
        }
        Insert: {
          altitude_ft?: number | null
          delay_minutes?: number | null
          destination?: string | null
          eta?: string | null
          flight_number: string
          gate?: string | null
          id?: string
          last_updated?: string
          latitude?: number | null
          longitude?: number | null
          origin?: string | null
          speed_knots?: number | null
          status?: string | null
          user_id: string
        }
        Update: {
          altitude_ft?: number | null
          delay_minutes?: number | null
          destination?: string | null
          eta?: string | null
          flight_number?: string
          gate?: string | null
          id?: string
          last_updated?: string
          latitude?: number | null
          longitude?: number | null
          origin?: string | null
          speed_knots?: number | null
          status?: string | null
          user_id?: string
        }
        Relationships: []
      }
      flights_cache: {
        Row: {
          airline: string | null
          arrival_at: string | null
          avg_delay_pct: number | null
          departure_at: string | null
          destination: string
          duration_minutes: number | null
          fetched_at: string
          flight_number: string | null
          id: string
          origin: string
          price_brl: number | null
          stops: number | null
          user_id: string
        }
        Insert: {
          airline?: string | null
          arrival_at?: string | null
          avg_delay_pct?: number | null
          departure_at?: string | null
          destination: string
          duration_minutes?: number | null
          fetched_at?: string
          flight_number?: string | null
          id?: string
          origin: string
          price_brl?: number | null
          stops?: number | null
          user_id: string
        }
        Update: {
          airline?: string | null
          arrival_at?: string | null
          avg_delay_pct?: number | null
          departure_at?: string | null
          destination?: string
          duration_minutes?: number | null
          fetched_at?: string
          flight_number?: string | null
          id?: string
          origin?: string
          price_brl?: number | null
          stops?: number | null
          user_id?: string
        }
        Relationships: []
      }
      forum_moderators: {
        Row: {
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      forum_posts: {
        Row: {
          content: string
          created_at: string
          id: string
          topic_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string
          created_at?: string
          id?: string
          topic_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          topic_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_posts_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "forum_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_topics: {
        Row: {
          content: string
          created_at: string
          id: string
          is_locked: boolean
          is_pinned: boolean
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string
          created_at?: string
          id?: string
          is_locked?: boolean
          is_pinned?: boolean
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_locked?: boolean
          is_pinned?: boolean
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      global_rss_sources: {
        Row: {
          active: boolean
          category: string
          country: string
          created_at: string
          feed_url: string
          icon_emoji: string | null
          id: string
          name: string
          network: string
        }
        Insert: {
          active?: boolean
          category?: string
          country?: string
          created_at?: string
          feed_url: string
          icon_emoji?: string | null
          id?: string
          name: string
          network?: string
        }
        Update: {
          active?: boolean
          category?: string
          country?: string
          created_at?: string
          feed_url?: string
          icon_emoji?: string | null
          id?: string
          name?: string
          network?: string
        }
        Relationships: []
      }
      goals: {
        Row: {
          created_at: string
          current_amount: number
          deadline: string | null
          id: string
          name: string
          status: string
          target_amount: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_amount?: number
          deadline?: string | null
          id?: string
          name: string
          status?: string
          target_amount?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_amount?: number
          deadline?: string | null
          id?: string
          name?: string
          status?: string
          target_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      health_affective_goals: {
        Row: {
          active: boolean | null
          created_at: string
          current_week: number | null
          id: string
          target_per_week: number | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean | null
          created_at?: string
          current_week?: number | null
          id?: string
          target_per_week?: number | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean | null
          created_at?: string
          current_week?: number | null
          id?: string
          target_per_week?: number | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      health_chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          role?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      health_exercises_daily: {
        Row: {
          activity_type: string | null
          created_at: string
          date: string
          duration_min: number | null
          id: string
          intensity: string | null
          notes: string | null
          steps: number | null
          user_id: string
        }
        Insert: {
          activity_type?: string | null
          created_at?: string
          date?: string
          duration_min?: number | null
          id?: string
          intensity?: string | null
          notes?: string | null
          steps?: number | null
          user_id: string
        }
        Update: {
          activity_type?: string | null
          created_at?: string
          date?: string
          duration_min?: number | null
          id?: string
          intensity?: string | null
          notes?: string | null
          steps?: number | null
          user_id?: string
        }
        Relationships: []
      }
      health_family_contacts: {
        Row: {
          birthday: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          phone: string | null
          relationship: string | null
          user_id: string
        }
        Insert: {
          birthday?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          relationship?: string | null
          user_id: string
        }
        Update: {
          birthday?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          relationship?: string | null
          user_id?: string
        }
        Relationships: []
      }
      health_family_interactions: {
        Row: {
          contact_id: string | null
          created_at: string
          date: string
          duration_min: number | null
          id: string
          interaction_type: string | null
          notes: string | null
          user_id: string
        }
        Insert: {
          contact_id?: string | null
          created_at?: string
          date?: string
          duration_min?: number | null
          id?: string
          interaction_type?: string | null
          notes?: string | null
          user_id: string
        }
        Update: {
          contact_id?: string | null
          created_at?: string
          date?: string
          duration_min?: number | null
          id?: string
          interaction_type?: string | null
          notes?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_family_interactions_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "health_family_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      health_life_goals: {
        Row: {
          created_at: string
          description: string | null
          horizon: string
          id: string
          justification: string | null
          status: string
          target_date: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          horizon?: string
          id?: string
          justification?: string | null
          status?: string
          target_date?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          horizon?: string
          id?: string
          justification?: string | null
          status?: string
          target_date?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      health_medication_logs: {
        Row: {
          created_at: string
          id: string
          medication_id: string | null
          notes: string | null
          scheduled_time: string | null
          status: string
          taken_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          medication_id?: string | null
          notes?: string | null
          scheduled_time?: string | null
          status?: string
          taken_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          medication_id?: string | null
          notes?: string | null
          scheduled_time?: string | null
          status?: string
          taken_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_medication_logs_medication_id_fkey"
            columns: ["medication_id"]
            isOneToOne: false
            referencedRelation: "health_medications"
            referencedColumns: ["id"]
          },
        ]
      }
      health_medications: {
        Row: {
          active: boolean
          created_at: string
          dosage: string | null
          expiry_date: string | null
          frequency: string | null
          id: string
          instructions: string | null
          name: string
          schedule_times: string[] | null
          stock_qty: number | null
          treatment_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          dosage?: string | null
          expiry_date?: string | null
          frequency?: string | null
          id?: string
          instructions?: string | null
          name: string
          schedule_times?: string[] | null
          stock_qty?: number | null
          treatment_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          dosage?: string | null
          expiry_date?: string | null
          frequency?: string | null
          id?: string
          instructions?: string | null
          name?: string
          schedule_times?: string[] | null
          stock_qty?: number | null
          treatment_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_medications_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "health_treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      health_nutrition_daily: {
        Row: {
          calories: number | null
          created_at: string
          date: string
          id: string
          meal_name: string
          notes: string | null
          user_id: string
        }
        Insert: {
          calories?: number | null
          created_at?: string
          date?: string
          id?: string
          meal_name: string
          notes?: string | null
          user_id: string
        }
        Update: {
          calories?: number | null
          created_at?: string
          date?: string
          id?: string
          meal_name?: string
          notes?: string | null
          user_id?: string
        }
        Relationships: []
      }
      health_profiles: {
        Row: {
          activity_level: string | null
          age: number | null
          bigfive_agreeableness: number | null
          bigfive_conscientiousness: number | null
          bigfive_date: string | null
          bigfive_extraversion: number | null
          bigfive_neuroticism: number | null
          bigfive_openness: number | null
          created_at: string
          daily_calorie_target: number | null
          daily_steps_target: number | null
          enneagram: string | null
          fasting_enabled: boolean | null
          fasting_window_end: string | null
          fasting_window_start: string | null
          goal: string | null
          height_cm: number | null
          id: string
          limitations: string[] | null
          mbti: string | null
          other_tests: Json | null
          religion: string | null
          sex: string | null
          spiritual_practices: Json | null
          updated_at: string
          user_id: string
          weekly_activity_target: number | null
          weekly_hours_target: number | null
          weight_kg: number | null
        }
        Insert: {
          activity_level?: string | null
          age?: number | null
          bigfive_agreeableness?: number | null
          bigfive_conscientiousness?: number | null
          bigfive_date?: string | null
          bigfive_extraversion?: number | null
          bigfive_neuroticism?: number | null
          bigfive_openness?: number | null
          created_at?: string
          daily_calorie_target?: number | null
          daily_steps_target?: number | null
          enneagram?: string | null
          fasting_enabled?: boolean | null
          fasting_window_end?: string | null
          fasting_window_start?: string | null
          goal?: string | null
          height_cm?: number | null
          id?: string
          limitations?: string[] | null
          mbti?: string | null
          other_tests?: Json | null
          religion?: string | null
          sex?: string | null
          spiritual_practices?: Json | null
          updated_at?: string
          user_id: string
          weekly_activity_target?: number | null
          weekly_hours_target?: number | null
          weight_kg?: number | null
        }
        Update: {
          activity_level?: string | null
          age?: number | null
          bigfive_agreeableness?: number | null
          bigfive_conscientiousness?: number | null
          bigfive_date?: string | null
          bigfive_extraversion?: number | null
          bigfive_neuroticism?: number | null
          bigfive_openness?: number | null
          created_at?: string
          daily_calorie_target?: number | null
          daily_steps_target?: number | null
          enneagram?: string | null
          fasting_enabled?: boolean | null
          fasting_window_end?: string | null
          fasting_window_start?: string | null
          goal?: string | null
          height_cm?: number | null
          id?: string
          limitations?: string[] | null
          mbti?: string | null
          other_tests?: Json | null
          religion?: string | null
          sex?: string | null
          spiritual_practices?: Json | null
          updated_at?: string
          user_id?: string
          weekly_activity_target?: number | null
          weekly_hours_target?: number | null
          weight_kg?: number | null
        }
        Relationships: []
      }
      health_spirituality_events: {
        Row: {
          created_at: string
          date: string
          duration_min: number | null
          event_type: string | null
          id: string
          notes: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          date?: string
          duration_min?: number | null
          event_type?: string | null
          id?: string
          notes?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          duration_min?: number | null
          event_type?: string | null
          id?: string
          notes?: string | null
          user_id?: string
        }
        Relationships: []
      }
      health_treatments: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          doctor_name: string | null
          end_date: string | null
          id: string
          name: string
          start_date: string | null
          treatment_type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          doctor_name?: string | null
          end_date?: string | null
          id?: string
          name: string
          start_date?: string | null
          treatment_type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          doctor_name?: string | null
          end_date?: string | null
          id?: string
          name?: string
          start_date?: string | null
          treatment_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      hotels_enriched: {
        Row: {
          city: string
          fetched_at: string
          id: string
          image_url: string | null
          metro_nearby: number | null
          name: string
          price_night_brl: number | null
          rating: number | null
          restaurants_nearby: number | null
          security_score: number | null
          stars: number | null
          user_id: string
        }
        Insert: {
          city: string
          fetched_at?: string
          id?: string
          image_url?: string | null
          metro_nearby?: number | null
          name: string
          price_night_brl?: number | null
          rating?: number | null
          restaurants_nearby?: number | null
          security_score?: number | null
          stars?: number | null
          user_id: string
        }
        Update: {
          city?: string
          fetched_at?: string
          id?: string
          image_url?: string | null
          metro_nearby?: number | null
          name?: string
          price_night_brl?: number | null
          rating?: number | null
          restaurants_nearby?: number | null
          security_score?: number | null
          stars?: number | null
          user_id?: string
        }
        Relationships: []
      }
      household_profiles: {
        Row: {
          created_at: string
          employment_type: string
          family_members_count: number
          id: string
          last_updated: string
          main_country: string
          monthly_income_brl: number
          monthly_income_usd: number
          net_worth_brl: number
          net_worth_usd: number
          tax_regime_br: string | null
          tax_regime_us: string | null
          user_id: string
          wealth_badge: string | null
          wealth_class: string | null
        }
        Insert: {
          created_at?: string
          employment_type?: string
          family_members_count?: number
          id?: string
          last_updated?: string
          main_country?: string
          monthly_income_brl?: number
          monthly_income_usd?: number
          net_worth_brl?: number
          net_worth_usd?: number
          tax_regime_br?: string | null
          tax_regime_us?: string | null
          user_id: string
          wealth_badge?: string | null
          wealth_class?: string | null
        }
        Update: {
          created_at?: string
          employment_type?: string
          family_members_count?: number
          id?: string
          last_updated?: string
          main_country?: string
          monthly_income_brl?: number
          monthly_income_usd?: number
          net_worth_brl?: number
          net_worth_usd?: number
          tax_regime_br?: string | null
          tax_regime_us?: string | null
          user_id?: string
          wealth_badge?: string | null
          wealth_class?: string | null
        }
        Relationships: []
      }
      inflacao_pessoal: {
        Row: {
          competencia: string
          created_at: string
          detalhes: Json | null
          id: string
          ipca_oficial_pct: number
          ipca_pessoal_pct: number
          user_id: string
        }
        Insert: {
          competencia: string
          created_at?: string
          detalhes?: Json | null
          id?: string
          ipca_oficial_pct?: number
          ipca_pessoal_pct?: number
          user_id: string
        }
        Update: {
          competencia?: string
          created_at?: string
          detalhes?: Json | null
          id?: string
          ipca_oficial_pct?: number
          ipca_pessoal_pct?: number
          user_id?: string
        }
        Relationships: []
      }
      inflation_metrics: {
        Row: {
          avg_price_30d: number | null
          avg_price_365d: number | null
          avg_price_90d: number | null
          calculated_at: string | null
          id: string
          item_inflation_index: number | null
          metadata: Json | null
          product_id: string | null
          source: string | null
          variation_30d: number | null
          variation_365d: number | null
          variation_90d: number | null
        }
        Insert: {
          avg_price_30d?: number | null
          avg_price_365d?: number | null
          avg_price_90d?: number | null
          calculated_at?: string | null
          id?: string
          item_inflation_index?: number | null
          metadata?: Json | null
          product_id?: string | null
          source?: string | null
          variation_30d?: number | null
          variation_365d?: number | null
          variation_90d?: number | null
        }
        Update: {
          avg_price_30d?: number | null
          avg_price_365d?: number | null
          avg_price_90d?: number | null
          calculated_at?: string | null
          id?: string
          item_inflation_index?: number | null
          metadata?: Json | null
          product_id?: string | null
          source?: string | null
          variation_30d?: number | null
          variation_365d?: number | null
          variation_90d?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "inflation_metrics_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products_master"
            referencedColumns: ["id"]
          },
        ]
      }
      ingredient_profiles: {
        Row: {
          additives_list: Json | null
          allergens_list: Json | null
          claims_list: Json | null
          created_at: string | null
          id: string
          ingredients_list: Json | null
          ingredients_text: string | null
          processing_notes: Json | null
          product_id: string | null
          source: string | null
          updated_at: string | null
        }
        Insert: {
          additives_list?: Json | null
          allergens_list?: Json | null
          claims_list?: Json | null
          created_at?: string | null
          id?: string
          ingredients_list?: Json | null
          ingredients_text?: string | null
          processing_notes?: Json | null
          product_id?: string | null
          source?: string | null
          updated_at?: string | null
        }
        Update: {
          additives_list?: Json | null
          allergens_list?: Json | null
          claims_list?: Json | null
          created_at?: string | null
          id?: string
          ingredients_list?: Json | null
          ingredients_text?: string | null
          processing_notes?: Json | null
          product_id?: string | null
          source?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ingredient_profiles_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products_master"
            referencedColumns: ["id"]
          },
        ]
      }
      installments: {
        Row: {
          category_id: string | null
          created_at: string
          description: string | null
          id: string
          installment_amount: number
          installment_count: number
          installment_identifier: string | null
          invoice_id: string | null
          member_id: string | null
          name: string
          payment_method: string
          start_date: string
          status: string
          total_amount: number
          updated_at: string
          user_id: string
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          installment_amount?: number
          installment_count?: number
          installment_identifier?: string | null
          invoice_id?: string | null
          member_id?: string | null
          name: string
          payment_method?: string
          start_date?: string
          status?: string
          total_amount?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          installment_amount?: number
          installment_count?: number
          installment_identifier?: string | null
          invoice_id?: string | null
          member_id?: string | null
          name?: string
          payment_method?: string
          start_date?: string
          status?: string
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "installments_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "installments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "card_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "installments_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      investments: {
        Row: {
          average_price: number
          broker: string | null
          created_at: string
          current_price: number
          id: string
          member_id: string | null
          name: string
          notes: string | null
          quantity: number
          ticker: string | null
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          average_price?: number
          broker?: string | null
          created_at?: string
          current_price?: number
          id?: string
          member_id?: string | null
          name: string
          notes?: string | null
          quantity?: number
          ticker?: string | null
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          average_price?: number
          broker?: string | null
          created_at?: string
          current_price?: number
          id?: string
          member_id?: string | null
          name?: string
          notes?: string | null
          quantity?: number
          ticker?: string | null
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "investments_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      ipca_mensal: {
        Row: {
          acumulado_12m_pct: number | null
          competencia: string
          created_at: string
          grupo: string
          id: string
          variacao_pct: number
        }
        Insert: {
          acumulado_12m_pct?: number | null
          competencia: string
          created_at?: string
          grupo: string
          id?: string
          variacao_pct?: number
        }
        Update: {
          acumulado_12m_pct?: number | null
          competencia?: string
          created_at?: string
          grupo?: string
          id?: string
          variacao_pct?: number
        }
        Relationships: []
      }
      ir_dependents: {
        Row: {
          alimony: boolean | null
          base_year: number
          birth_date: string | null
          cpf: string | null
          created_at: string
          id: string
          name: string
          relationship: string
          user_id: string
        }
        Insert: {
          alimony?: boolean | null
          base_year: number
          birth_date?: string | null
          cpf?: string | null
          created_at?: string
          id?: string
          name: string
          relationship?: string
          user_id: string
        }
        Update: {
          alimony?: boolean | null
          base_year?: number
          birth_date?: string | null
          cpf?: string | null
          created_at?: string
          id?: string
          name?: string
          relationship?: string
          user_id?: string
        }
        Relationships: []
      }
      ir_documents: {
        Row: {
          ai_categorized: boolean | null
          ai_extracted_data: Json | null
          amount: number
          base_year: number
          category: string
          cnpj_cpf_source: string | null
          created_at: string
          description: string
          document_date: string | null
          file_name: string | null
          file_path: string | null
          file_type: string | null
          id: string
          notes: string | null
          source_name: string | null
          subcategory: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_categorized?: boolean | null
          ai_extracted_data?: Json | null
          amount?: number
          base_year: number
          category: string
          cnpj_cpf_source?: string | null
          created_at?: string
          description: string
          document_date?: string | null
          file_name?: string | null
          file_path?: string | null
          file_type?: string | null
          id?: string
          notes?: string | null
          source_name?: string | null
          subcategory?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_categorized?: boolean | null
          ai_extracted_data?: Json | null
          amount?: number
          base_year?: number
          category?: string
          cnpj_cpf_source?: string | null
          created_at?: string
          description?: string
          document_date?: string | null
          file_name?: string | null
          file_path?: string | null
          file_type?: string | null
          id?: string
          notes?: string | null
          source_name?: string | null
          subcategory?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ir_simulations: {
        Row: {
          base_year: number
          created_at: string
          declaration_type: string | null
          details: Json | null
          id: string
          refund_or_pay: number
          tax_due: number
          tax_withheld: number
          taxable_base: number
          total_deductions: number
          total_income: number
          user_id: string
        }
        Insert: {
          base_year: number
          created_at?: string
          declaration_type?: string | null
          details?: Json | null
          id?: string
          refund_or_pay?: number
          tax_due?: number
          tax_withheld?: number
          taxable_base?: number
          total_deductions?: number
          total_income?: number
          user_id: string
        }
        Update: {
          base_year?: number
          created_at?: string
          declaration_type?: string | null
          details?: Json | null
          id?: string
          refund_or_pay?: number
          tax_due?: number
          tax_withheld?: number
          taxable_base?: number
          total_deductions?: number
          total_income?: number
          user_id?: string
        }
        Relationships: []
      }
      liquidity_allocator_history: {
        Row: {
          brl_amount: number
          created_at: string
          dividend_focus: boolean
          id: string
          investment_horizon: string
          market_region: string
          result_snapshot: Json
          risk_profile: string
          selected_stocks: string[]
          signal_date: string | null
          signal_snapshot: Json
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          brl_amount?: number
          created_at?: string
          dividend_focus?: boolean
          id?: string
          investment_horizon?: string
          market_region?: string
          result_snapshot?: Json
          risk_profile?: string
          selected_stocks?: string[]
          signal_date?: string | null
          signal_snapshot?: Json
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          brl_amount?: number
          created_at?: string
          dividend_focus?: boolean
          id?: string
          investment_horizon?: string
          market_region?: string
          result_snapshot?: Json
          risk_profile?: string
          selected_stocks?: string[]
          signal_date?: string | null
          signal_snapshot?: Json
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      module_access: {
        Row: {
          guest_allowed: boolean
          id: string
          module_key: string
          module_label: string
          updated_at: string
        }
        Insert: {
          guest_allowed?: boolean
          id?: string
          module_key: string
          module_label: string
          updated_at?: string
        }
        Update: {
          guest_allowed?: boolean
          id?: string
          module_key?: string
          module_label?: string
          updated_at?: string
        }
        Relationships: []
      }
      moto_comparisons: {
        Row: {
          analysis_markdown: string | null
          created_at: string | null
          id: string
          user_id: string
          vehicles: Json | null
          winner: string | null
        }
        Insert: {
          analysis_markdown?: string | null
          created_at?: string | null
          id?: string
          user_id: string
          vehicles?: Json | null
          winner?: string | null
        }
        Update: {
          analysis_markdown?: string | null
          created_at?: string | null
          id?: string
          user_id?: string
          vehicles?: Json | null
          winner?: string | null
        }
        Relationships: []
      }
      moto_favorites: {
        Row: {
          brand: string
          brand_code: string | null
          created_at: string | null
          fipe_code: string | null
          fipe_price: number | null
          fuel: string | null
          id: string
          model: string
          model_code: string | null
          notes: string | null
          user_id: string
          year_code: string | null
          year_label: string | null
        }
        Insert: {
          brand: string
          brand_code?: string | null
          created_at?: string | null
          fipe_code?: string | null
          fipe_price?: number | null
          fuel?: string | null
          id?: string
          model: string
          model_code?: string | null
          notes?: string | null
          user_id: string
          year_code?: string | null
          year_label?: string | null
        }
        Update: {
          brand?: string
          brand_code?: string | null
          created_at?: string | null
          fipe_code?: string | null
          fipe_price?: number | null
          fuel?: string | null
          id?: string
          model?: string
          model_code?: string | null
          notes?: string | null
          user_id?: string
          year_code?: string | null
          year_label?: string | null
        }
        Relationships: []
      }
      moto_profiles: {
        Row: {
          city: string | null
          created_at: string | null
          current_vehicle: Json | null
          id: string
          preferences: Json | null
          state: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          city?: string | null
          created_at?: string | null
          current_vehicle?: Json | null
          id?: string
          preferences?: Json | null
          state?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          city?: string | null
          created_at?: string | null
          current_vehicle?: Json | null
          id?: string
          preferences?: Json | null
          state?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      news_audit_log: {
        Row: {
          action: string
          created_at: string | null
          details: Json | null
          id: string
          network: string | null
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string | null
          details?: Json | null
          id?: string
          network?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          network?: string | null
          user_id?: string
        }
        Relationships: []
      }
      news_feed_cache: {
        Row: {
          author_avatar: string | null
          author_username: string | null
          content: string | null
          dedup_hash: string | null
          external_post_id: string
          fetched_at: string | null
          id: string
          media_type: string | null
          media_url: string | null
          network: string
          original_url: string | null
          posted_at: string | null
          user_id: string
        }
        Insert: {
          author_avatar?: string | null
          author_username?: string | null
          content?: string | null
          dedup_hash?: string | null
          external_post_id: string
          fetched_at?: string | null
          id?: string
          media_type?: string | null
          media_url?: string | null
          network: string
          original_url?: string | null
          posted_at?: string | null
          user_id: string
        }
        Update: {
          author_avatar?: string | null
          author_username?: string | null
          content?: string | null
          dedup_hash?: string | null
          external_post_id?: string
          fetched_at?: string | null
          id?: string
          media_type?: string | null
          media_url?: string | null
          network?: string
          original_url?: string | null
          posted_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      nutrition_facts: {
        Row: {
          carbs_100g: number | null
          created_at: string | null
          data_confidence: number | null
          energy_kcal_100g: number | null
          fiber_100g: number | null
          id: string
          product_id: string | null
          proteins_100g: number | null
          raw_payload: Json | null
          saturated_fat_100g: number | null
          serving_size_text: string | null
          sodium_mg_100g: number | null
          source: string | null
          sugars_100g: number | null
          total_fat_100g: number | null
          trans_fat_100g: number | null
          updated_at: string | null
        }
        Insert: {
          carbs_100g?: number | null
          created_at?: string | null
          data_confidence?: number | null
          energy_kcal_100g?: number | null
          fiber_100g?: number | null
          id?: string
          product_id?: string | null
          proteins_100g?: number | null
          raw_payload?: Json | null
          saturated_fat_100g?: number | null
          serving_size_text?: string | null
          sodium_mg_100g?: number | null
          source?: string | null
          sugars_100g?: number | null
          total_fat_100g?: number | null
          trans_fat_100g?: number | null
          updated_at?: string | null
        }
        Update: {
          carbs_100g?: number | null
          created_at?: string | null
          data_confidence?: number | null
          energy_kcal_100g?: number | null
          fiber_100g?: number | null
          id?: string
          product_id?: string | null
          proteins_100g?: number | null
          raw_payload?: Json | null
          saturated_fat_100g?: number | null
          serving_size_text?: string | null
          sodium_mg_100g?: number | null
          source?: string | null
          sugars_100g?: number | null
          total_fat_100g?: number | null
          trans_fat_100g?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nutrition_facts_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products_master"
            referencedColumns: ["id"]
          },
        ]
      }
      onc_consulta_cache: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          query_hash: string
          query_params: Json
          resultado: Json
          total_encontrados: number | null
        }
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          query_hash: string
          query_params?: Json
          resultado?: Json
          total_encontrados?: number | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          query_hash?: string
          query_params?: Json
          resultado?: Json
          total_encontrados?: number | null
        }
        Relationships: []
      }
      onc_ia_chat_historico: {
        Row: {
          created_at: string
          id: string
          mensagens: Json
          numero_processo: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          mensagens?: Json
          numero_processo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          mensagens?: Json
          numero_processo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      onc_movimentacoes: {
        Row: {
          codigo_nacional: string | null
          complemento: string | null
          created_at: string
          data_hora: string | null
          descricao: string | null
          id: string
          novo: boolean | null
          processo_id: string
          tipo_movimentacao: string | null
        }
        Insert: {
          codigo_nacional?: string | null
          complemento?: string | null
          created_at?: string
          data_hora?: string | null
          descricao?: string | null
          id?: string
          novo?: boolean | null
          processo_id: string
          tipo_movimentacao?: string | null
        }
        Update: {
          codigo_nacional?: string | null
          complemento?: string | null
          created_at?: string
          data_hora?: string | null
          descricao?: string | null
          id?: string
          novo?: boolean | null
          processo_id?: string
          tipo_movimentacao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "onc_movimentacoes_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "onc_processos_salvos"
            referencedColumns: ["id"]
          },
        ]
      }
      onc_prazos_processuais: {
        Row: {
          created_at: string
          data_base: string
          data_vencimento: string | null
          duracao_dias: number
          id: string
          observacoes: string | null
          processo_id: string | null
          status: string
          tipo_contagem: string
          tipo_prazo: string
          user_id: string
        }
        Insert: {
          created_at?: string
          data_base: string
          data_vencimento?: string | null
          duracao_dias?: number
          id?: string
          observacoes?: string | null
          processo_id?: string | null
          status?: string
          tipo_contagem?: string
          tipo_prazo: string
          user_id: string
        }
        Update: {
          created_at?: string
          data_base?: string
          data_vencimento?: string | null
          duracao_dias?: number
          id?: string
          observacoes?: string | null
          processo_id?: string | null
          status?: string
          tipo_contagem?: string
          tipo_prazo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onc_prazos_processuais_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "onc_processos_salvos"
            referencedColumns: ["id"]
          },
        ]
      }
      onc_processos_favoritos: {
        Row: {
          created_at: string
          dados_resumo: Json | null
          id: string
          numero_processo: string
          processo_id: string | null
          segmento: string | null
          tribunal: string
          ultima_visualizacao: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          dados_resumo?: Json | null
          id?: string
          numero_processo: string
          processo_id?: string | null
          segmento?: string | null
          tribunal: string
          ultima_visualizacao?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          dados_resumo?: Json | null
          id?: string
          numero_processo?: string
          processo_id?: string | null
          segmento?: string | null
          tribunal?: string
          ultima_visualizacao?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onc_processos_favoritos_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "onc_processos_salvos"
            referencedColumns: ["id"]
          },
        ]
      }
      onc_processos_salvos: {
        Row: {
          created_at: string
          dados_completos: Json | null
          id: string
          monitorar_automaticamente: boolean | null
          numero_processo: string
          segmento: string | null
          tribunal: string
          ultima_atualizacao: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          dados_completos?: Json | null
          id?: string
          monitorar_automaticamente?: boolean | null
          numero_processo: string
          segmento?: string | null
          tribunal: string
          ultima_atualizacao?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          dados_completos?: Json | null
          id?: string
          monitorar_automaticamente?: boolean | null
          numero_processo?: string
          segmento?: string | null
          tribunal?: string
          ultima_atualizacao?: string | null
          user_id?: string
        }
        Relationships: []
      }
      page_visits: {
        Row: {
          id: string
          page: string
          user_agent: string | null
          visited_at: string
          visitor_id: string
        }
        Insert: {
          id?: string
          page?: string
          user_agent?: string | null
          visited_at?: string
          visitor_id?: string
        }
        Update: {
          id?: string
          page?: string
          user_agent?: string | null
          visited_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      payment_events: {
        Row: {
          amount_brl: number | null
          created_at: string
          event_type: string
          id: string
          mp_payment_id: string | null
          payload: Json | null
          status: string | null
          user_id: string | null
        }
        Insert: {
          amount_brl?: number | null
          created_at?: string
          event_type: string
          id?: string
          mp_payment_id?: string | null
          payload?: Json | null
          status?: string | null
          user_id?: string | null
        }
        Update: {
          amount_brl?: number | null
          created_at?: string
          event_type?: string
          id?: string
          mp_payment_id?: string | null
          payload?: Json | null
          status?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      pension_profiles: {
        Row: {
          average_contrib_brl: number | null
          birth_date: string | null
          contribution_start_date: string | null
          contribution_time_years: number | null
          cpf: string | null
          created_at: string
          employer_match_pct: number | null
          gender: string | null
          id: string
          private_pension_balance_brl: number | null
          private_pension_monthly_contrib_brl: number | null
          regime: string
          target_retirement_age: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          average_contrib_brl?: number | null
          birth_date?: string | null
          contribution_start_date?: string | null
          contribution_time_years?: number | null
          cpf?: string | null
          created_at?: string
          employer_match_pct?: number | null
          gender?: string | null
          id?: string
          private_pension_balance_brl?: number | null
          private_pension_monthly_contrib_brl?: number | null
          regime?: string
          target_retirement_age?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          average_contrib_brl?: number | null
          birth_date?: string | null
          contribution_start_date?: string | null
          contribution_time_years?: number | null
          cpf?: string | null
          created_at?: string
          employer_match_pct?: number | null
          gender?: string | null
          id?: string
          private_pension_balance_brl?: number | null
          private_pension_monthly_contrib_brl?: number | null
          regime?: string
          target_retirement_age?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      price_observations: {
        Row: {
          city: string | null
          confidence: number | null
          created_at: string | null
          currency: string | null
          id: string
          metadata: Json | null
          observed_at: string
          package_size_unit: string | null
          package_size_value: number | null
          price_per_kg: number | null
          price_per_l: number | null
          price_value: number
          product_id: string | null
          promotional_price: number | null
          retailer_id: string | null
          source_type: string | null
          source_url: string | null
          state: string | null
        }
        Insert: {
          city?: string | null
          confidence?: number | null
          created_at?: string | null
          currency?: string | null
          id?: string
          metadata?: Json | null
          observed_at?: string
          package_size_unit?: string | null
          package_size_value?: number | null
          price_per_kg?: number | null
          price_per_l?: number | null
          price_value: number
          product_id?: string | null
          promotional_price?: number | null
          retailer_id?: string | null
          source_type?: string | null
          source_url?: string | null
          state?: string | null
        }
        Update: {
          city?: string | null
          confidence?: number | null
          created_at?: string | null
          currency?: string | null
          id?: string
          metadata?: Json | null
          observed_at?: string
          package_size_unit?: string | null
          package_size_value?: number | null
          price_per_kg?: number | null
          price_per_l?: number | null
          price_value?: number
          product_id?: string | null
          promotional_price?: number | null
          retailer_id?: string | null
          source_type?: string | null
          source_url?: string | null
          state?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "price_observations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products_master"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_observations_retailer_id_fkey"
            columns: ["retailer_id"]
            isOneToOne: false
            referencedRelation: "retailers"
            referencedColumns: ["id"]
          },
        ]
      }
      product_aliases: {
        Row: {
          alias_brand: string | null
          alias_name: string
          created_at: string | null
          id: string
          product_id: string | null
          source: string | null
        }
        Insert: {
          alias_brand?: string | null
          alias_name: string
          created_at?: string | null
          id?: string
          product_id?: string | null
          source?: string | null
        }
        Update: {
          alias_brand?: string | null
          alias_name?: string
          created_at?: string | null
          id?: string
          product_id?: string | null
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_aliases_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products_master"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          created_at: string | null
          id: string
          image_type: string | null
          product_id: string | null
          source: string | null
          storage_path: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          image_type?: string | null
          product_id?: string | null
          source?: string | null
          storage_path?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          image_type?: string | null
          product_id?: string | null
          source?: string | null
          storage_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products_master"
            referencedColumns: ["id"]
          },
        ]
      }
      products_master: {
        Row: {
          additives: Json | null
          allergens: Json | null
          barcode: string | null
          brand: string | null
          canonical_name: string
          category: string | null
          created_at: string | null
          default_image_url: string | null
          id: string
          metadata: Json | null
          normalized_quantity_grams: number | null
          normalized_quantity_ml: number | null
          nova_group: number | null
          nutri_score: string | null
          open_food_facts_id: string | null
          package_size_unit: string | null
          package_size_value: number | null
          source_primary: string | null
          subcategory: string | null
          updated_at: string | null
        }
        Insert: {
          additives?: Json | null
          allergens?: Json | null
          barcode?: string | null
          brand?: string | null
          canonical_name: string
          category?: string | null
          created_at?: string | null
          default_image_url?: string | null
          id?: string
          metadata?: Json | null
          normalized_quantity_grams?: number | null
          normalized_quantity_ml?: number | null
          nova_group?: number | null
          nutri_score?: string | null
          open_food_facts_id?: string | null
          package_size_unit?: string | null
          package_size_value?: number | null
          source_primary?: string | null
          subcategory?: string | null
          updated_at?: string | null
        }
        Update: {
          additives?: Json | null
          allergens?: Json | null
          barcode?: string | null
          brand?: string | null
          canonical_name?: string
          category?: string | null
          created_at?: string | null
          default_image_url?: string | null
          id?: string
          metadata?: Json | null
          normalized_quantity_grams?: number | null
          normalized_quantity_ml?: number | null
          nova_group?: number | null
          nutri_score?: string | null
          open_food_facts_id?: string | null
          package_size_unit?: string | null
          package_size_value?: number | null
          source_primary?: string | null
          subcategory?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          access_mode: string
          approved: boolean
          avatar_url: string | null
          created_at: string
          daily_summary_email: boolean
          daily_summary_telegram: boolean
          display_name: string | null
          email: string | null
          id: string
          is_guest: boolean
          telegram_chat_id: string | null
          timezone: string
          unlimited_storage: boolean
          updated_at: string
          user_id: string
          wonc_tour_completed_at: string | null
        }
        Insert: {
          access_mode?: string
          approved?: boolean
          avatar_url?: string | null
          created_at?: string
          daily_summary_email?: boolean
          daily_summary_telegram?: boolean
          display_name?: string | null
          email?: string | null
          id?: string
          is_guest?: boolean
          telegram_chat_id?: string | null
          timezone?: string
          unlimited_storage?: boolean
          updated_at?: string
          user_id: string
          wonc_tour_completed_at?: string | null
        }
        Update: {
          access_mode?: string
          approved?: boolean
          avatar_url?: string | null
          created_at?: string
          daily_summary_email?: boolean
          daily_summary_telegram?: boolean
          display_name?: string | null
          email?: string | null
          id?: string
          is_guest?: boolean
          telegram_chat_id?: string | null
          timezone?: string
          unlimited_storage?: boolean
          updated_at?: string
          user_id?: string
          wonc_tour_completed_at?: string | null
        }
        Relationships: []
      }
      public_data_matches: {
        Row: {
          cpf: string | null
          created_at: string
          description: string | null
          id: string
          last_checked: string
          source: string
          url_reference: string | null
          user_id: string
        }
        Insert: {
          cpf?: string | null
          created_at?: string
          description?: string | null
          id?: string
          last_checked?: string
          source: string
          url_reference?: string | null
          user_id: string
        }
        Update: {
          cpf?: string | null
          created_at?: string
          description?: string | null
          id?: string
          last_checked?: string
          source?: string
          url_reference?: string | null
          user_id?: string
        }
        Relationships: []
      }
      purchase_decisions: {
        Row: {
          can_pay_cash: boolean
          created_at: string
          financing_options: string | null
          id: string
          item_name: string
          need_level: string
          need_now: boolean
          price_brl: number
          recommendation: string | null
          tax_estimate_brl: number | null
          total_cost_cash_discount_brl: number | null
          total_cost_financing_brl: number | null
          total_interest_brl: number | null
          user_id: string
        }
        Insert: {
          can_pay_cash?: boolean
          created_at?: string
          financing_options?: string | null
          id?: string
          item_name: string
          need_level?: string
          need_now?: boolean
          price_brl?: number
          recommendation?: string | null
          tax_estimate_brl?: number | null
          total_cost_cash_discount_brl?: number | null
          total_cost_financing_brl?: number | null
          total_interest_brl?: number | null
          user_id: string
        }
        Update: {
          can_pay_cash?: boolean
          created_at?: string
          financing_options?: string | null
          id?: string
          item_name?: string
          need_level?: string
          need_now?: boolean
          price_brl?: number
          recommendation?: string | null
          tax_estimate_brl?: number | null
          total_cost_cash_discount_brl?: number | null
          total_cost_financing_brl?: number | null
          total_interest_brl?: number | null
          user_id?: string
        }
        Relationships: []
      }
      recommendation_logs: {
        Row: {
          analysis_run_id: string | null
          created_at: string | null
          id: string
          recommendation_payload: Json | null
          recommendation_type: string | null
          user_id: string
        }
        Insert: {
          analysis_run_id?: string | null
          created_at?: string | null
          id?: string
          recommendation_payload?: Json | null
          recommendation_type?: string | null
          user_id: string
        }
        Update: {
          analysis_run_id?: string | null
          created_at?: string | null
          id?: string
          recommendation_payload?: Json | null
          recommendation_type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recommendation_logs_analysis_run_id_fkey"
            columns: ["analysis_run_id"]
            isOneToOne: false
            referencedRelation: "analysis_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      report_history: {
        Row: {
          content_markdown: string
          created_at: string
          date_from: string | null
          date_to: string | null
          id: string
          module_keys: string[]
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content_markdown?: string
          created_at?: string
          date_from?: string | null
          date_to?: string | null
          id?: string
          module_keys?: string[]
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content_markdown?: string
          created_at?: string
          date_from?: string | null
          date_to?: string | null
          id?: string
          module_keys?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      retailers: {
        Row: {
          city: string | null
          country: string | null
          created_at: string | null
          id: string
          metadata: Json | null
          retailer_name: string
          retailer_type: string | null
          source: string | null
          state: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string | null
          id?: string
          metadata?: Json | null
          retailer_name: string
          retailer_type?: string | null
          source?: string | null
          state?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string | null
          id?: string
          metadata?: Json | null
          retailer_name?: string
          retailer_type?: string | null
          source?: string | null
          state?: string | null
        }
        Relationships: []
      }
      saved_social_posts: {
        Row: {
          author_avatar: string | null
          author_username: string | null
          content: string | null
          created_at: string | null
          external_post_id: string
          id: string
          media_type: string | null
          media_url: string | null
          network: string
          original_url: string | null
          posted_at: string | null
          relevance_score: number | null
          tags: string[] | null
          user_id: string
        }
        Insert: {
          author_avatar?: string | null
          author_username?: string | null
          content?: string | null
          created_at?: string | null
          external_post_id: string
          id?: string
          media_type?: string | null
          media_url?: string | null
          network: string
          original_url?: string | null
          posted_at?: string | null
          relevance_score?: number | null
          tags?: string[] | null
          user_id: string
        }
        Update: {
          author_avatar?: string | null
          author_username?: string | null
          content?: string | null
          created_at?: string | null
          external_post_id?: string
          id?: string
          media_type?: string | null
          media_url?: string | null
          network?: string
          original_url?: string | null
          posted_at?: string | null
          relevance_score?: number | null
          tags?: string[] | null
          user_id?: string
        }
        Relationships: []
      }
      scratch_attachments: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          file_type: string | null
          id: string
          scratch_note_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          file_type?: string | null
          id?: string
          scratch_note_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          file_type?: string | null
          id?: string
          scratch_note_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scratch_attachments_scratch_note_id_fkey"
            columns: ["scratch_note_id"]
            isOneToOne: false
            referencedRelation: "scratch_notes"
            referencedColumns: ["id"]
          },
        ]
      }
      scratch_notes: {
        Row: {
          category: string
          content: string | null
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          content?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          content?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      searches: {
        Row: {
          article_content: string | null
          created_at: string
          id: string
          topic: string
          user_id: string
          videos: Json | null
        }
        Insert: {
          article_content?: string | null
          created_at?: string
          id?: string
          topic: string
          user_id: string
          videos?: Json | null
        }
        Update: {
          article_content?: string | null
          created_at?: string
          id?: string
          topic?: string
          user_id?: string
          videos?: Json | null
        }
        Relationships: []
      }
      secure_vault: {
        Row: {
          created_at: string
          encrypted_blob: string
          id: string
          iv: string
          label: string
          salt: string
          updated_at: string
          user_id: string
          vault_type: string
        }
        Insert: {
          created_at?: string
          encrypted_blob: string
          id?: string
          iv: string
          label?: string
          salt: string
          updated_at?: string
          user_id: string
          vault_type?: string
        }
        Update: {
          created_at?: string
          encrypted_blob?: string
          id?: string
          iv?: string
          label?: string
          salt?: string
          updated_at?: string
          user_id?: string
          vault_type?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          amount_brl: number | null
          cancel_at: string | null
          cancelled_at: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          last_payment_at: string | null
          mp_payment_id: string | null
          mp_preference_id: string | null
          mp_subscription_id: string | null
          payment_method: string | null
          plan: string
          status: string
          trial_ends_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_brl?: number | null
          cancel_at?: string | null
          cancelled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          last_payment_at?: string | null
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          mp_subscription_id?: string | null
          payment_method?: string | null
          plan?: string
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_brl?: number | null
          cancel_at?: string | null
          cancelled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          last_payment_at?: string | null
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          mp_subscription_id?: string | null
          payment_method?: string | null
          plan?: string
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      tax_and_rate_daily: {
        Row: {
          cdi_annual: number | null
          country: string
          created_at: string
          date: string
          icms_media: number | null
          id: string
          inpc_12m: number | null
          inss_table_json: Json | null
          iof_cambio: number | null
          ipca_12m: number | null
          irpf_table_json: Json | null
          notes: string | null
          selic_annual: number | null
          us_cpi_12m: number | null
          us_fed_funds: number | null
          us_treasury_10y: number | null
        }
        Insert: {
          cdi_annual?: number | null
          country?: string
          created_at?: string
          date?: string
          icms_media?: number | null
          id?: string
          inpc_12m?: number | null
          inss_table_json?: Json | null
          iof_cambio?: number | null
          ipca_12m?: number | null
          irpf_table_json?: Json | null
          notes?: string | null
          selic_annual?: number | null
          us_cpi_12m?: number | null
          us_fed_funds?: number | null
          us_treasury_10y?: number | null
        }
        Update: {
          cdi_annual?: number | null
          country?: string
          created_at?: string
          date?: string
          icms_media?: number | null
          id?: string
          inpc_12m?: number | null
          inss_table_json?: Json | null
          iof_cambio?: number | null
          ipca_12m?: number | null
          irpf_table_json?: Json | null
          notes?: string | null
          selic_annual?: number | null
          us_cpi_12m?: number | null
          us_fed_funds?: number | null
          us_treasury_10y?: number | null
        }
        Relationships: []
      }
      transactions: {
        Row: {
          account_id: string | null
          amount: number
          bank_account_id: string | null
          category_id: string | null
          created_at: string
          date: string
          description: string
          due_date: string | null
          id: string
          import_source: string | null
          installment_identifier: string | null
          invoice_id: string | null
          is_recurring: boolean
          is_virtual: boolean
          linked_bill_id: string | null
          member_id: string | null
          notes: string | null
          recurring_type: string | null
          type: string
          user_id: string
        }
        Insert: {
          account_id?: string | null
          amount?: number
          bank_account_id?: string | null
          category_id?: string | null
          created_at?: string
          date?: string
          description: string
          due_date?: string | null
          id?: string
          import_source?: string | null
          installment_identifier?: string | null
          invoice_id?: string | null
          is_recurring?: boolean
          is_virtual?: boolean
          linked_bill_id?: string | null
          member_id?: string | null
          notes?: string | null
          recurring_type?: string | null
          type?: string
          user_id: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          bank_account_id?: string | null
          category_id?: string | null
          created_at?: string
          date?: string
          description?: string
          due_date?: string | null
          id?: string
          import_source?: string | null
          installment_identifier?: string | null
          invoice_id?: string | null
          is_recurring?: boolean
          is_virtual?: boolean
          linked_bill_id?: string | null
          member_id?: string | null
          notes?: string | null
          recurring_type?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_bank_account_id_fkey"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "card_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_linked_bill_id_fkey"
            columns: ["linked_bill_id"]
            isOneToOne: false
            referencedRelation: "bills_checklist"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_agent_analyses: {
        Row: {
          adults: number | null
          analysis_markdown: string
          children: number | null
          created_at: string
          depart_date: string | null
          destination: string
          destination_label: string | null
          id: string
          origin: string
          return_date: string | null
          search_history_id: string | null
          user_id: string
        }
        Insert: {
          adults?: number | null
          analysis_markdown?: string
          children?: number | null
          created_at?: string
          depart_date?: string | null
          destination: string
          destination_label?: string | null
          id?: string
          origin: string
          return_date?: string | null
          search_history_id?: string | null
          user_id: string
        }
        Update: {
          adults?: number | null
          analysis_markdown?: string
          children?: number | null
          created_at?: string
          depart_date?: string | null
          destination?: string
          destination_label?: string | null
          id?: string
          origin?: string
          return_date?: string | null
          search_history_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_agent_analyses_search_history_id_fkey"
            columns: ["search_history_id"]
            isOneToOne: false
            referencedRelation: "travel_search_history"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_packages: {
        Row: {
          car_price_brl: number | null
          created_at: string
          days: number | null
          departure_date: string | null
          destination: string
          details: Json | null
          extras_estimate_brl: number | null
          flight_price_brl: number | null
          food_estimate_brl: number | null
          grand_total_brl: number | null
          hotel_price_brl: number | null
          id: string
          leisure_estimate_brl: number | null
          origin: string
          package_total_brl: number | null
          return_date: string | null
          score: number | null
          transfer_price_brl: number | null
          transport_estimate_brl: number | null
          travelers: number | null
          user_id: string
        }
        Insert: {
          car_price_brl?: number | null
          created_at?: string
          days?: number | null
          departure_date?: string | null
          destination: string
          details?: Json | null
          extras_estimate_brl?: number | null
          flight_price_brl?: number | null
          food_estimate_brl?: number | null
          grand_total_brl?: number | null
          hotel_price_brl?: number | null
          id?: string
          leisure_estimate_brl?: number | null
          origin: string
          package_total_brl?: number | null
          return_date?: string | null
          score?: number | null
          transfer_price_brl?: number | null
          transport_estimate_brl?: number | null
          travelers?: number | null
          user_id: string
        }
        Update: {
          car_price_brl?: number | null
          created_at?: string
          days?: number | null
          departure_date?: string | null
          destination?: string
          details?: Json | null
          extras_estimate_brl?: number | null
          flight_price_brl?: number | null
          food_estimate_brl?: number | null
          grand_total_brl?: number | null
          hotel_price_brl?: number | null
          id?: string
          leisure_estimate_brl?: number | null
          origin?: string
          package_total_brl?: number | null
          return_date?: string | null
          score?: number | null
          transfer_price_brl?: number | null
          transport_estimate_brl?: number | null
          travelers?: number | null
          user_id?: string
        }
        Relationships: []
      }
      travel_preferences: {
        Row: {
          created_at: string
          favorite_airlines: string[] | null
          favorite_origins: string[] | null
          high_security_priority: boolean | null
          hotel_max_price_night: number | null
          hotel_min_stars: number | null
          id: string
          travel_type: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          favorite_airlines?: string[] | null
          favorite_origins?: string[] | null
          high_security_priority?: boolean | null
          hotel_max_price_night?: number | null
          hotel_min_stars?: number | null
          id?: string
          travel_type?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          favorite_airlines?: string[] | null
          favorite_origins?: string[] | null
          high_security_priority?: boolean | null
          hotel_max_price_night?: number | null
          hotel_min_stars?: number | null
          id?: string
          travel_type?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      travel_profile_presets: {
        Row: {
          created_at: string
          favorite_airlines: string[] | null
          favorite_origins: string[] | null
          high_security_priority: boolean | null
          hotel_max_price_night: number | null
          hotel_min_stars: number | null
          id: string
          label: string
          travel_type: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          favorite_airlines?: string[] | null
          favorite_origins?: string[] | null
          high_security_priority?: boolean | null
          hotel_max_price_night?: number | null
          hotel_min_stars?: number | null
          id?: string
          label?: string
          travel_type?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          favorite_airlines?: string[] | null
          favorite_origins?: string[] | null
          high_security_priority?: boolean | null
          hotel_max_price_night?: number | null
          hotel_min_stars?: number | null
          id?: string
          label?: string
          travel_type?: string | null
          user_id?: string
        }
        Relationships: []
      }
      travel_search_history: {
        Row: {
          adults: number
          children: number
          depart_date: string | null
          destination: string
          destination_label: string | null
          id: string
          luggage_qty: number
          luggage_weight: string | null
          notes: string | null
          origin: string
          packages_json: Json | null
          return_date: string | null
          searched_at: string
          user_id: string
        }
        Insert: {
          adults?: number
          children?: number
          depart_date?: string | null
          destination: string
          destination_label?: string | null
          id?: string
          luggage_qty?: number
          luggage_weight?: string | null
          notes?: string | null
          origin: string
          packages_json?: Json | null
          return_date?: string | null
          searched_at?: string
          user_id: string
        }
        Update: {
          adults?: number
          children?: number
          depart_date?: string | null
          destination?: string
          destination_label?: string | null
          id?: string
          luggage_qty?: number
          luggage_weight?: string | null
          notes?: string | null
          origin?: string
          packages_json?: Json | null
          return_date?: string | null
          searched_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_disabled_sources: {
        Row: {
          created_at: string
          id: string
          source_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          source_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          source_id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_rss_sources: {
        Row: {
          added_at: string
          enabled: boolean
          id: string
          label: string | null
          network: string
          source_identifier: string
          user_id: string
        }
        Insert: {
          added_at?: string
          enabled?: boolean
          id?: string
          label?: string | null
          network?: string
          source_identifier: string
          user_id: string
        }
        Update: {
          added_at?: string
          enabled?: boolean
          id?: string
          label?: string | null
          network?: string
          source_identifier?: string
          user_id?: string
        }
        Relationships: []
      }
      user_saved_products: {
        Row: {
          created_at: string | null
          id: string
          is_favorite: boolean | null
          is_in_shopping_list: boolean | null
          last_price_update_at: string | null
          personal_notes: string | null
          product_id: string
          shopping_list_checked: boolean | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_favorite?: boolean | null
          is_in_shopping_list?: boolean | null
          last_price_update_at?: string | null
          personal_notes?: string | null
          product_id: string
          shopping_list_checked?: boolean | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_favorite?: boolean | null
          is_in_shopping_list?: boolean | null
          last_price_update_at?: string | null
          personal_notes?: string | null
          product_id?: string
          shopping_list_checked?: boolean | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_saved_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products_master"
            referencedColumns: ["id"]
          },
        ]
      }
      user_social_tokens: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          encrypted_access_token: string
          encrypted_refresh_token: string | null
          expires_at: string | null
          id: string
          iv: string
          network: string
          salt: string
          updated_at: string | null
          user_data: Json | null
          user_id: string
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          encrypted_access_token: string
          encrypted_refresh_token?: string | null
          expires_at?: string | null
          id?: string
          iv: string
          network: string
          salt: string
          updated_at?: string | null
          user_data?: Json | null
          user_id: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          encrypted_access_token?: string
          encrypted_refresh_token?: string | null
          expires_at?: string | null
          id?: string
          iv?: string
          network?: string
          salt?: string
          updated_at?: string | null
          user_data?: Json | null
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      usuario_perfil_inflacao: {
        Row: {
          consumo_kml: number | null
          created_at: string
          estado: string
          gasto_alimentacao: number | null
          gasto_combustivel: number | null
          gasto_comunicacao: number | null
          gasto_educacao: number | null
          gasto_energia: number | null
          gasto_habitacao: number | null
          gasto_outros: number | null
          gasto_saude: number | null
          gasto_vestuario: number | null
          id: string
          km_mes: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          consumo_kml?: number | null
          created_at?: string
          estado?: string
          gasto_alimentacao?: number | null
          gasto_combustivel?: number | null
          gasto_comunicacao?: number | null
          gasto_educacao?: number | null
          gasto_energia?: number | null
          gasto_habitacao?: number | null
          gasto_outros?: number | null
          gasto_saude?: number | null
          gasto_vestuario?: number | null
          id?: string
          km_mes?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          consumo_kml?: number | null
          created_at?: string
          estado?: string
          gasto_alimentacao?: number | null
          gasto_combustivel?: number | null
          gasto_comunicacao?: number | null
          gasto_educacao?: number | null
          gasto_energia?: number | null
          gasto_habitacao?: number | null
          gasto_outros?: number | null
          gasto_saude?: number | null
          gasto_vestuario?: number | null
          id?: string
          km_mes?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vault_history: {
        Row: {
          changed_at: string
          encrypted_blob: string
          id: string
          iv: string
          label: string
          salt: string
          user_id: string
          vault_entry_id: string
          vault_type: string
        }
        Insert: {
          changed_at?: string
          encrypted_blob: string
          id?: string
          iv: string
          label?: string
          salt: string
          user_id: string
          vault_entry_id: string
          vault_type?: string
        }
        Update: {
          changed_at?: string
          encrypted_blob?: string
          id?: string
          iv?: string
          label?: string
          salt?: string
          user_id?: string
          vault_entry_id?: string
          vault_type?: string
        }
        Relationships: []
      }
      wonc_access_restriction_rules: {
        Row: {
          class_id: string | null
          created_at: string
          ends_at: string | null
          id: string
          legal_basis: string | null
          level: Database["public"]["Enums"]["wonc_archival_access_level"]
          metadata_id: string | null
          notes: string | null
          starts_at: string | null
        }
        Insert: {
          class_id?: string | null
          created_at?: string
          ends_at?: string | null
          id?: string
          legal_basis?: string | null
          level: Database["public"]["Enums"]["wonc_archival_access_level"]
          metadata_id?: string | null
          notes?: string | null
          starts_at?: string | null
        }
        Update: {
          class_id?: string | null
          created_at?: string
          ends_at?: string | null
          id?: string
          legal_basis?: string | null
          level?: Database["public"]["Enums"]["wonc_archival_access_level"]
          metadata_id?: string | null
          notes?: string | null
          starts_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_access_restriction_rules_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_access_restriction_rules_metadata_id_fkey"
            columns: ["metadata_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_metadata"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_ai_insights: {
        Row: {
          applied_at: string | null
          applied_by: string | null
          context_id: string
          context_type: string
          created_at: string
          generated_by: string | null
          id: string
          insight_kind: string
          model: string
          payload: Json
        }
        Insert: {
          applied_at?: string | null
          applied_by?: string | null
          context_id: string
          context_type: string
          created_at?: string
          generated_by?: string | null
          id?: string
          insight_kind: string
          model: string
          payload: Json
        }
        Update: {
          applied_at?: string | null
          applied_by?: string | null
          context_id?: string
          context_type?: string
          created_at?: string
          generated_by?: string | null
          id?: string
          insight_kind?: string
          model?: string
          payload?: Json
        }
        Relationships: []
      }
      wonc_archival_bindings: {
        Row: {
          binding_kind: string
          binding_value: string
          created_at: string
          default_class_id: string
          default_rule_id: string | null
          id: string
          notes: string | null
          unit_id: string | null
        }
        Insert: {
          binding_kind: string
          binding_value: string
          created_at?: string
          default_class_id: string
          default_rule_id?: string | null
          id?: string
          notes?: string | null
          unit_id?: string | null
        }
        Update: {
          binding_kind?: string
          binding_value?: string
          created_at?: string
          default_class_id?: string
          default_rule_id?: string | null
          id?: string
          notes?: string | null
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_archival_bindings_default_class_id_fkey"
            columns: ["default_class_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_archival_bindings_default_rule_id_fkey"
            columns: ["default_rule_id"]
            isOneToOne: false
            referencedRelation: "wonc_retention_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_archival_bindings_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_archival_class_versions: {
        Row: {
          changed_at: string
          changed_by: string | null
          class_id: string
          id: string
          reason: string | null
          snapshot: Json
          version: number
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          class_id: string
          id?: string
          reason?: string | null
          snapshot: Json
          version: number
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          class_id?: string
          id?: string
          reason?: string | null
          snapshot?: Json
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "wonc_archival_class_versions_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_classes"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_archival_classes: {
        Row: {
          code: string
          competent_unit_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          normative_basis: string | null
          notes: string | null
          parent_id: string | null
          status: string
          title: string
          updated_at: string
          validity_end: string | null
          validity_start: string | null
          version: number
        }
        Insert: {
          code: string
          competent_unit_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          normative_basis?: string | null
          notes?: string | null
          parent_id?: string | null
          status?: string
          title: string
          updated_at?: string
          validity_end?: string | null
          validity_start?: string | null
          version?: number
        }
        Update: {
          code?: string
          competent_unit_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          normative_basis?: string | null
          notes?: string | null
          parent_id?: string | null
          status?: string
          title?: string
          updated_at?: string
          validity_end?: string | null
          validity_start?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "wonc_archival_classes_competent_unit_id_fkey"
            columns: ["competent_unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_archival_classes_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_classes"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_archival_events: {
        Row: {
          actor_id: string | null
          after_state: Json | null
          before_state: Json | null
          created_at: string
          document_id: string | null
          event_type: Database["public"]["Enums"]["wonc_archival_event_type"]
          id: string
          justification: string | null
          metadata_id: string | null
          process_id: string | null
          related_batch_id: string | null
          related_review_id: string | null
          severity: string
          unit_id: string | null
        }
        Insert: {
          actor_id?: string | null
          after_state?: Json | null
          before_state?: Json | null
          created_at?: string
          document_id?: string | null
          event_type: Database["public"]["Enums"]["wonc_archival_event_type"]
          id?: string
          justification?: string | null
          metadata_id?: string | null
          process_id?: string | null
          related_batch_id?: string | null
          related_review_id?: string | null
          severity?: string
          unit_id?: string | null
        }
        Update: {
          actor_id?: string | null
          after_state?: Json | null
          before_state?: Json | null
          created_at?: string
          document_id?: string | null
          event_type?: Database["public"]["Enums"]["wonc_archival_event_type"]
          id?: string
          justification?: string | null
          metadata_id?: string | null
          process_id?: string | null
          related_batch_id?: string | null
          related_review_id?: string | null
          severity?: string
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_archival_events_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "wonc_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_archival_events_metadata_id_fkey"
            columns: ["metadata_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_metadata"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_archival_events_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "wonc_processes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_archival_events_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_archival_metadata: {
        Row: {
          access_basis: string | null
          access_level: Database["public"]["Enums"]["wonc_archival_access_level"]
          class_id: string | null
          classification_origin: Database["public"]["Enums"]["wonc_archival_classification_origin"]
          classified_at: string | null
          classified_by: string | null
          created_at: string
          current_phase_until: string | null
          document_id: string | null
          final_destination: Database["public"]["Enums"]["wonc_archival_destination"]
          format: string | null
          id: string
          initial_event_at: string | null
          integrity_hash: string | null
          intermediate_phase_until: string | null
          legacy: boolean
          legacy_confidence: number | null
          object_kind: Database["public"]["Enums"]["wonc_archival_object_kind"]
          observations: string | null
          phase: Database["public"]["Enums"]["wonc_archival_phase"]
          preservation_required: boolean
          process_id: string | null
          retention_suspended: boolean
          rule_id: string | null
          support: string | null
          suspension_reason: string | null
          unit_id: string | null
          updated_at: string
        }
        Insert: {
          access_basis?: string | null
          access_level?: Database["public"]["Enums"]["wonc_archival_access_level"]
          class_id?: string | null
          classification_origin?: Database["public"]["Enums"]["wonc_archival_classification_origin"]
          classified_at?: string | null
          classified_by?: string | null
          created_at?: string
          current_phase_until?: string | null
          document_id?: string | null
          final_destination?: Database["public"]["Enums"]["wonc_archival_destination"]
          format?: string | null
          id?: string
          initial_event_at?: string | null
          integrity_hash?: string | null
          intermediate_phase_until?: string | null
          legacy?: boolean
          legacy_confidence?: number | null
          object_kind: Database["public"]["Enums"]["wonc_archival_object_kind"]
          observations?: string | null
          phase?: Database["public"]["Enums"]["wonc_archival_phase"]
          preservation_required?: boolean
          process_id?: string | null
          retention_suspended?: boolean
          rule_id?: string | null
          support?: string | null
          suspension_reason?: string | null
          unit_id?: string | null
          updated_at?: string
        }
        Update: {
          access_basis?: string | null
          access_level?: Database["public"]["Enums"]["wonc_archival_access_level"]
          class_id?: string | null
          classification_origin?: Database["public"]["Enums"]["wonc_archival_classification_origin"]
          classified_at?: string | null
          classified_by?: string | null
          created_at?: string
          current_phase_until?: string | null
          document_id?: string | null
          final_destination?: Database["public"]["Enums"]["wonc_archival_destination"]
          format?: string | null
          id?: string
          initial_event_at?: string | null
          integrity_hash?: string | null
          intermediate_phase_until?: string | null
          legacy?: boolean
          legacy_confidence?: number | null
          object_kind?: Database["public"]["Enums"]["wonc_archival_object_kind"]
          observations?: string | null
          phase?: Database["public"]["Enums"]["wonc_archival_phase"]
          preservation_required?: boolean
          process_id?: string | null
          retention_suspended?: boolean
          rule_id?: string | null
          support?: string | null
          suspension_reason?: string | null
          unit_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_archival_metadata_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_archival_metadata_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: true
            referencedRelation: "wonc_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_archival_metadata_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: true
            referencedRelation: "wonc_processes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_archival_metadata_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "wonc_retention_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_archival_metadata_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_archival_reviews: {
        Row: {
          decision: Database["public"]["Enums"]["wonc_archival_destination"]
          id: string
          justification: string
          metadata_id: string
          reviewed_at: string
          reviewer_id: string | null
          unit_id: string | null
        }
        Insert: {
          decision: Database["public"]["Enums"]["wonc_archival_destination"]
          id?: string
          justification: string
          metadata_id: string
          reviewed_at?: string
          reviewer_id?: string | null
          unit_id?: string | null
        }
        Update: {
          decision?: Database["public"]["Enums"]["wonc_archival_destination"]
          id?: string
          justification?: string
          metadata_id?: string
          reviewed_at?: string
          reviewer_id?: string | null
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_archival_reviews_metadata_id_fkey"
            columns: ["metadata_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_metadata"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_archival_reviews_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_archival_user_roles: {
        Row: {
          active: boolean
          created_at: string
          expires_at: string | null
          id: string
          role: Database["public"]["Enums"]["wonc_archival_role"]
          unit_id: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          expires_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["wonc_archival_role"]
          unit_id: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          expires_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["wonc_archival_role"]
          unit_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_archival_user_roles_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          actor_type: string
          after_state: Json | null
          before_state: Json | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          ip_address: string | null
          justification: string | null
          result: string
          severity: string
          unit_id: string | null
          user_agent: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          actor_type?: string
          after_state?: Json | null
          before_state?: Json | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          ip_address?: string | null
          justification?: string | null
          result?: string
          severity?: string
          unit_id?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_type?: string
          after_state?: Json | null
          before_state?: Json | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          ip_address?: string | null
          justification?: string | null
          result?: string
          severity?: string
          unit_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_audit_logs_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_dashboard_insights_cache: {
        Row: {
          expires_at: string
          generated_at: string
          id: string
          model: string | null
          payload: Json
          unit_id: string | null
          user_id: string
        }
        Insert: {
          expires_at?: string
          generated_at?: string
          id?: string
          model?: string | null
          payload: Json
          unit_id?: string | null
          user_id: string
        }
        Update: {
          expires_at?: string
          generated_at?: string
          id?: string
          model?: string | null
          payload?: Json
          unit_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_dashboard_insights_cache_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_disposition_batch_items: {
        Row: {
          batch_id: string
          created_at: string
          id: string
          metadata_id: string
          notes: string | null
        }
        Insert: {
          batch_id: string
          created_at?: string
          id?: string
          metadata_id: string
          notes?: string | null
        }
        Update: {
          batch_id?: string
          created_at?: string
          id?: string
          metadata_id?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_disposition_batch_items_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "wonc_disposition_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_disposition_batch_items_metadata_id_fkey"
            columns: ["metadata_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_metadata"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_disposition_batches: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          authorized_at: string | null
          authorized_by: string | null
          created_at: string
          created_by: string | null
          executed_at: string | null
          executed_by: string | null
          id: string
          justification: string | null
          status: Database["public"]["Enums"]["wonc_disposition_batch_status"]
          title: string
          unit_id: string | null
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          authorized_at?: string | null
          authorized_by?: string | null
          created_at?: string
          created_by?: string | null
          executed_at?: string | null
          executed_by?: string | null
          id?: string
          justification?: string | null
          status?: Database["public"]["Enums"]["wonc_disposition_batch_status"]
          title: string
          unit_id?: string | null
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          authorized_at?: string | null
          authorized_by?: string | null
          created_at?: string
          created_by?: string | null
          executed_at?: string | null
          executed_by?: string | null
          id?: string
          justification?: string | null
          status?: Database["public"]["Enums"]["wonc_disposition_batch_status"]
          title?: string
          unit_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_disposition_batches_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_document_comments: {
        Row: {
          anchor: Json | null
          author_id: string
          body: string
          created_at: string
          document_id: string
          id: string
          resolved_at: string | null
          resolved_by: string | null
          version_number: number | null
        }
        Insert: {
          anchor?: Json | null
          author_id: string
          body: string
          created_at?: string
          document_id: string
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          version_number?: number | null
        }
        Update: {
          anchor?: Json | null
          author_id?: string
          body?: string
          created_at?: string
          document_id?: string
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          version_number?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_document_comments_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "wonc_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_document_versions: {
        Row: {
          authored_by: string
          change_note: string | null
          created_at: string
          document_id: string
          hash_sha256: string | null
          id: string
          storage_path: string | null
          version_number: number
        }
        Insert: {
          authored_by: string
          change_note?: string | null
          created_at?: string
          document_id: string
          hash_sha256?: string | null
          id?: string
          storage_path?: string | null
          version_number: number
        }
        Update: {
          authored_by?: string
          change_note?: string | null
          created_at?: string
          document_id?: string
          hash_sha256?: string | null
          id?: string
          storage_path?: string | null
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "wonc_document_versions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "wonc_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_documents: {
        Row: {
          ai_summary: string | null
          author_id: string
          created_at: string
          current_version: number
          doc_kind: Database["public"]["Enums"]["wonc_doc_kind"]
          file_format: string | null
          file_size_bytes: number | null
          hash_sha256: string | null
          id: string
          locked_at: string | null
          locked_by: string | null
          metadata: Json
          ocr_text: string | null
          process_id: string | null
          secrecy: Database["public"]["Enums"]["wonc_secrecy"]
          status: string
          storage_path: string | null
          title: string
          unit_id: string
          updated_at: string
        }
        Insert: {
          ai_summary?: string | null
          author_id: string
          created_at?: string
          current_version?: number
          doc_kind: Database["public"]["Enums"]["wonc_doc_kind"]
          file_format?: string | null
          file_size_bytes?: number | null
          hash_sha256?: string | null
          id?: string
          locked_at?: string | null
          locked_by?: string | null
          metadata?: Json
          ocr_text?: string | null
          process_id?: string | null
          secrecy?: Database["public"]["Enums"]["wonc_secrecy"]
          status?: string
          storage_path?: string | null
          title: string
          unit_id: string
          updated_at?: string
        }
        Update: {
          ai_summary?: string | null
          author_id?: string
          created_at?: string
          current_version?: number
          doc_kind?: Database["public"]["Enums"]["wonc_doc_kind"]
          file_format?: string | null
          file_size_bytes?: number | null
          hash_sha256?: string | null
          id?: string
          locked_at?: string | null
          locked_by?: string | null
          metadata?: Json
          ocr_text?: string | null
          process_id?: string | null
          secrecy?: Database["public"]["Enums"]["wonc_secrecy"]
          status?: string
          storage_path?: string | null
          title?: string
          unit_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_documents_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "wonc_processes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_documents_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_external_invitations: {
        Row: {
          accepted_at: string | null
          accepted_user_id: string | null
          created_at: string
          email: string
          expires_at: string
          full_name: string | null
          id: string
          invited_by: string
          process_id: string | null
          token_hash: string
          unit_id: string | null
        }
        Insert: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          created_at?: string
          email: string
          expires_at: string
          full_name?: string | null
          id?: string
          invited_by: string
          process_id?: string | null
          token_hash: string
          unit_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          full_name?: string | null
          id?: string
          invited_by?: string
          process_id?: string | null
          token_hash?: string
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_external_invitations_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "wonc_processes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_external_invitations_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_invites: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          last_sent_at: string | null
          message: string | null
          redeemed_at: string | null
          redeemed_by: string | null
          role: Database["public"]["Enums"]["wonc_unit_role"]
          status: string
          token: string
          token_hash: string | null
          unit_id: string
        }
        Insert: {
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          last_sent_at?: string | null
          message?: string | null
          redeemed_at?: string | null
          redeemed_by?: string | null
          role: Database["public"]["Enums"]["wonc_unit_role"]
          status?: string
          token?: string
          token_hash?: string | null
          unit_id: string
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          last_sent_at?: string | null
          message?: string | null
          redeemed_at?: string | null
          redeemed_by?: string | null
          role?: Database["public"]["Enums"]["wonc_unit_role"]
          status?: string
          token?: string
          token_hash?: string | null
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_invites_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_legacy_classification_queue: {
        Row: {
          confidence: number | null
          created_at: string
          id: string
          metadata_id: string
          reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          suggested_class_id: string | null
        }
        Insert: {
          confidence?: number | null
          created_at?: string
          id?: string
          metadata_id: string
          reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          suggested_class_id?: string | null
        }
        Update: {
          confidence?: number | null
          created_at?: string
          id?: string
          metadata_id?: string
          reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          suggested_class_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_legacy_classification_queue_metadata_id_fkey"
            columns: ["metadata_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_metadata"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_legacy_classification_queue_suggested_class_id_fkey"
            columns: ["suggested_class_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_classes"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_meeting_participants: {
        Row: {
          attended: boolean | null
          external_email: string | null
          external_name: string | null
          id: string
          joined_at: string | null
          left_at: string | null
          meeting_id: string
          user_id: string | null
        }
        Insert: {
          attended?: boolean | null
          external_email?: string | null
          external_name?: string | null
          id?: string
          joined_at?: string | null
          left_at?: string | null
          meeting_id: string
          user_id?: string | null
        }
        Update: {
          attended?: boolean | null
          external_email?: string | null
          external_name?: string | null
          id?: string
          joined_at?: string | null
          left_at?: string | null
          meeting_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_meeting_participants_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "wonc_meetings"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_meetings: {
        Row: {
          created_at: string
          description: string | null
          duration_minutes: number
          id: string
          meeting_link: string | null
          notes: string | null
          organizer_id: string
          process_id: string | null
          provider: string
          starts_at: string
          status: Database["public"]["Enums"]["wonc_meeting_status"]
          title: string
          unit_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          meeting_link?: string | null
          notes?: string | null
          organizer_id: string
          process_id?: string | null
          provider?: string
          starts_at: string
          status?: Database["public"]["Enums"]["wonc_meeting_status"]
          title: string
          unit_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          meeting_link?: string | null
          notes?: string | null
          organizer_id?: string
          process_id?: string | null
          provider?: string
          starts_at?: string
          status?: Database["public"]["Enums"]["wonc_meeting_status"]
          title?: string
          unit_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_meetings_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "wonc_processes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_meetings_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_messages: {
        Row: {
          author_id: string | null
          author_kind: string
          body: string
          context_id: string
          context_type: string
          created_at: string
          id: string
          metadata: Json
          pinned: boolean
          reply_to_id: string | null
        }
        Insert: {
          author_id?: string | null
          author_kind?: string
          body: string
          context_id: string
          context_type: string
          created_at?: string
          id?: string
          metadata?: Json
          pinned?: boolean
          reply_to_id?: string | null
        }
        Update: {
          author_id?: string | null
          author_kind?: string
          body?: string
          context_id?: string
          context_type?: string
          created_at?: string
          id?: string
          metadata?: Json
          pinned?: boolean
          reply_to_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "wonc_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_notifications: {
        Row: {
          body: string | null
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          kind: string
          link_url: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          kind: string
          link_url?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          kind?: string
          link_url?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      wonc_preservation_events: {
        Row: {
          event_kind: string
          format_after: string | null
          format_before: string | null
          hash_after: string | null
          hash_before: string | null
          id: string
          metadata_id: string
          notes: string | null
          performed_at: string
          performed_by: string | null
        }
        Insert: {
          event_kind: string
          format_after?: string | null
          format_before?: string | null
          hash_after?: string | null
          hash_before?: string | null
          id?: string
          metadata_id: string
          notes?: string | null
          performed_at?: string
          performed_by?: string | null
        }
        Update: {
          event_kind?: string
          format_after?: string | null
          format_before?: string | null
          hash_after?: string | null
          hash_before?: string | null
          id?: string
          metadata_id?: string
          notes?: string | null
          performed_at?: string
          performed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_preservation_events_metadata_id_fkey"
            columns: ["metadata_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_metadata"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_process_links: {
        Row: {
          created_at: string
          created_by: string
          id: string
          justification: string | null
          link_kind: Database["public"]["Enums"]["wonc_link_kind"]
          source_process_id: string
          target_process_id: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          justification?: string | null
          link_kind: Database["public"]["Enums"]["wonc_link_kind"]
          source_process_id: string
          target_process_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          justification?: string | null
          link_kind?: Database["public"]["Enums"]["wonc_link_kind"]
          source_process_id?: string
          target_process_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_process_links_source_process_id_fkey"
            columns: ["source_process_id"]
            isOneToOne: false
            referencedRelation: "wonc_processes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_process_links_target_process_id_fkey"
            columns: ["target_process_id"]
            isOneToOne: false
            referencedRelation: "wonc_processes"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_process_participants: {
        Row: {
          added_at: string
          added_by: string
          external_email: string | null
          external_name: string | null
          id: string
          kind: Database["public"]["Enums"]["wonc_participant_kind"]
          process_id: string
          user_id: string | null
        }
        Insert: {
          added_at?: string
          added_by: string
          external_email?: string | null
          external_name?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["wonc_participant_kind"]
          process_id: string
          user_id?: string | null
        }
        Update: {
          added_at?: string
          added_by?: string
          external_email?: string | null
          external_name?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["wonc_participant_kind"]
          process_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_process_participants_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "wonc_processes"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_process_status_history: {
        Row: {
          actor_id: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["wonc_process_status"] | null
          id: string
          process_id: string
          reason: string | null
          to_status: Database["public"]["Enums"]["wonc_process_status"]
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          from_status?:
            | Database["public"]["Enums"]["wonc_process_status"]
            | null
          id?: string
          process_id: string
          reason?: string | null
          to_status: Database["public"]["Enums"]["wonc_process_status"]
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          from_status?:
            | Database["public"]["Enums"]["wonc_process_status"]
            | null
          id?: string
          process_id?: string
          reason?: string | null
          to_status?: Database["public"]["Enums"]["wonc_process_status"]
        }
        Relationships: [
          {
            foreignKeyName: "wonc_process_status_history_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "wonc_processes"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_processes: {
        Row: {
          archived_at: string | null
          closed_at: string | null
          created_at: string
          created_by: string
          current_responsible_id: string | null
          current_unit_id: string
          full_description: string | null
          global_deadline: string | null
          id: string
          internal_id: string | null
          is_favorite_count: number
          metadata: Json
          origin_unit_id: string
          phase: string | null
          priority: Database["public"]["Enums"]["wonc_priority"]
          process_class: string | null
          process_number: string
          process_type: string
          secrecy: Database["public"]["Enums"]["wonc_secrecy"]
          short_description: string | null
          sla_hours: number | null
          status: Database["public"]["Enums"]["wonc_process_status"]
          subject: string
          tags: string[] | null
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          closed_at?: string | null
          created_at?: string
          created_by: string
          current_responsible_id?: string | null
          current_unit_id: string
          full_description?: string | null
          global_deadline?: string | null
          id?: string
          internal_id?: string | null
          is_favorite_count?: number
          metadata?: Json
          origin_unit_id: string
          phase?: string | null
          priority?: Database["public"]["Enums"]["wonc_priority"]
          process_class?: string | null
          process_number: string
          process_type: string
          secrecy?: Database["public"]["Enums"]["wonc_secrecy"]
          short_description?: string | null
          sla_hours?: number | null
          status?: Database["public"]["Enums"]["wonc_process_status"]
          subject: string
          tags?: string[] | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          closed_at?: string | null
          created_at?: string
          created_by?: string
          current_responsible_id?: string | null
          current_unit_id?: string
          full_description?: string | null
          global_deadline?: string | null
          id?: string
          internal_id?: string | null
          is_favorite_count?: number
          metadata?: Json
          origin_unit_id?: string
          phase?: string | null
          priority?: Database["public"]["Enums"]["wonc_priority"]
          process_class?: string | null
          process_number?: string
          process_type?: string
          secrecy?: Database["public"]["Enums"]["wonc_secrecy"]
          short_description?: string | null
          sla_hours?: number | null
          status?: Database["public"]["Enums"]["wonc_process_status"]
          subject?: string
          tags?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_processes_current_unit_id_fkey"
            columns: ["current_unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_processes_origin_unit_id_fkey"
            columns: ["origin_unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_recollection_batch_items: {
        Row: {
          batch_id: string
          id: string
          metadata_id: string
        }
        Insert: {
          batch_id: string
          id?: string
          metadata_id: string
        }
        Update: {
          batch_id?: string
          id?: string
          metadata_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_recollection_batch_items_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "wonc_recollection_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_recollection_batch_items_metadata_id_fkey"
            columns: ["metadata_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_metadata"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_recollection_batches: {
        Row: {
          created_at: string
          created_by: string | null
          destination_unit_id: string | null
          executed_at: string | null
          id: string
          justification: string | null
          origin_unit_id: string | null
          status: Database["public"]["Enums"]["wonc_disposition_batch_status"]
          title: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          destination_unit_id?: string | null
          executed_at?: string | null
          id?: string
          justification?: string | null
          origin_unit_id?: string | null
          status?: Database["public"]["Enums"]["wonc_disposition_batch_status"]
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          destination_unit_id?: string | null
          executed_at?: string | null
          id?: string
          justification?: string | null
          origin_unit_id?: string | null
          status?: Database["public"]["Enums"]["wonc_disposition_batch_status"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_recollection_batches_destination_unit_id_fkey"
            columns: ["destination_unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_recollection_batches_origin_unit_id_fkey"
            columns: ["origin_unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_retention_rule_versions: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: string
          reason: string | null
          rule_id: string
          snapshot: Json
          version: number
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          reason?: string | null
          rule_id: string
          snapshot: Json
          version: number
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          reason?: string | null
          rule_id?: string
          snapshot?: Json
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "wonc_retention_rule_versions_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "wonc_retention_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_retention_rules: {
        Row: {
          class_id: string
          competent_unit_id: string | null
          created_at: string
          current_phase_years: number
          custom_event_key: string | null
          document_species: string | null
          document_type: string | null
          exceptions: string | null
          final_destination: Database["public"]["Enums"]["wonc_archival_destination"]
          id: string
          initial_event: Database["public"]["Enums"]["wonc_retention_initial_event"]
          intermediate_phase_years: number
          normative_basis: string | null
          observations: string | null
          process_type: string | null
          schedule_id: string
          status: string
          updated_at: string
          validity_end: string | null
          validity_start: string | null
          version: number
        }
        Insert: {
          class_id: string
          competent_unit_id?: string | null
          created_at?: string
          current_phase_years?: number
          custom_event_key?: string | null
          document_species?: string | null
          document_type?: string | null
          exceptions?: string | null
          final_destination?: Database["public"]["Enums"]["wonc_archival_destination"]
          id?: string
          initial_event?: Database["public"]["Enums"]["wonc_retention_initial_event"]
          intermediate_phase_years?: number
          normative_basis?: string | null
          observations?: string | null
          process_type?: string | null
          schedule_id: string
          status?: string
          updated_at?: string
          validity_end?: string | null
          validity_start?: string | null
          version?: number
        }
        Update: {
          class_id?: string
          competent_unit_id?: string | null
          created_at?: string
          current_phase_years?: number
          custom_event_key?: string | null
          document_species?: string | null
          document_type?: string | null
          exceptions?: string | null
          final_destination?: Database["public"]["Enums"]["wonc_archival_destination"]
          id?: string
          initial_event?: Database["public"]["Enums"]["wonc_retention_initial_event"]
          intermediate_phase_years?: number
          normative_basis?: string | null
          observations?: string | null
          process_type?: string | null
          schedule_id?: string
          status?: string
          updated_at?: string
          validity_end?: string | null
          validity_start?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "wonc_retention_rules_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_retention_rules_competent_unit_id_fkey"
            columns: ["competent_unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_retention_rules_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "wonc_retention_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_retention_schedules: {
        Row: {
          approval_basis: string | null
          approved_at: string | null
          approved_by: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          scope: string
          status: string
          updated_at: string
          version: number
        }
        Insert: {
          approval_basis?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          scope?: string
          status?: string
          updated_at?: string
          version?: number
        }
        Update: {
          approval_basis?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          scope?: string
          status?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      wonc_signature_delegations: {
        Row: {
          active: boolean
          created_at: string
          delegate_id: string
          delegator_id: string
          ends_at: string
          id: string
          reason: string | null
          revoked_at: string | null
          revoked_reason: string | null
          scope: string
          starts_at: string
          unit_id: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          delegate_id: string
          delegator_id: string
          ends_at: string
          id?: string
          reason?: string | null
          revoked_at?: string | null
          revoked_reason?: string | null
          scope?: string
          starts_at?: string
          unit_id?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          delegate_id?: string
          delegator_id?: string
          ends_at?: string
          id?: string
          reason?: string | null
          revoked_at?: string | null
          revoked_reason?: string | null
          scope?: string
          starts_at?: string
          unit_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_signature_delegations_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_signature_events: {
        Row: {
          actor_id: string | null
          created_at: string
          event_type: string
          id: string
          ip_address: string | null
          participant_id: string | null
          payload: Json | null
          request_id: string
          user_agent: string | null
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          ip_address?: string | null
          participant_id?: string | null
          payload?: Json | null
          request_id: string
          user_agent?: string | null
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          ip_address?: string | null
          participant_id?: string | null
          payload?: Json | null
          request_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_signature_events_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "wonc_signature_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_signature_events_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "wonc_signature_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_signature_folder_items: {
        Row: {
          added_by: string
          created_at: string
          document_id: string
          document_version: number
          folder_id: string
          id: string
          position: number
          process_id: string | null
          signature_request_id: string | null
        }
        Insert: {
          added_by: string
          created_at?: string
          document_id: string
          document_version?: number
          folder_id: string
          id?: string
          position?: number
          process_id?: string | null
          signature_request_id?: string | null
        }
        Update: {
          added_by?: string
          created_at?: string
          document_id?: string
          document_version?: number
          folder_id?: string
          id?: string
          position?: number
          process_id?: string | null
          signature_request_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_signature_folder_items_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "wonc_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_signature_folder_items_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "wonc_signature_folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_signature_folder_items_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "wonc_processes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_signature_folder_items_signature_request_id_fkey"
            columns: ["signature_request_id"]
            isOneToOne: false
            referencedRelation: "wonc_signature_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_signature_folder_signers: {
        Row: {
          created_at: string
          folder_id: string
          id: string
          signer_email: string
          signer_name: string | null
          signer_role: string | null
          signer_user_id: string | null
          signing_order: number
        }
        Insert: {
          created_at?: string
          folder_id: string
          id?: string
          signer_email: string
          signer_name?: string | null
          signer_role?: string | null
          signer_user_id?: string | null
          signing_order?: number
        }
        Update: {
          created_at?: string
          folder_id?: string
          id?: string
          signer_email?: string
          signer_name?: string | null
          signer_role?: string | null
          signer_user_id?: string | null
          signing_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "wonc_signature_folder_signers_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "wonc_signature_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_signature_folders: {
        Row: {
          completed_at: string | null
          created_at: string
          description: string | null
          dispatched_at: string | null
          id: string
          is_sequential: boolean
          metadata: Json
          name: string
          owner_id: string
          status: string
          unit_id: string | null
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          dispatched_at?: string | null
          id?: string
          is_sequential?: boolean
          metadata?: Json
          name: string
          owner_id: string
          status?: string
          unit_id?: string | null
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          dispatched_at?: string | null
          id?: string
          is_sequential?: boolean
          metadata?: Json
          name?: string
          owner_id?: string
          status?: string
          unit_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_signature_folders_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_signature_participants: {
        Row: {
          created_at: string
          evidence: Json | null
          id: string
          link_token_hash: string | null
          refusal_reason: string | null
          refused_at: string | null
          request_id: string
          signed_at: string | null
          signer_email: string
          signer_name: string | null
          signer_role: string | null
          signer_user_id: string | null
          signing_order: number
          status: Database["public"]["Enums"]["wonc_signature_status"]
          viewed_at: string | null
        }
        Insert: {
          created_at?: string
          evidence?: Json | null
          id?: string
          link_token_hash?: string | null
          refusal_reason?: string | null
          refused_at?: string | null
          request_id: string
          signed_at?: string | null
          signer_email: string
          signer_name?: string | null
          signer_role?: string | null
          signer_user_id?: string | null
          signing_order?: number
          status?: Database["public"]["Enums"]["wonc_signature_status"]
          viewed_at?: string | null
        }
        Update: {
          created_at?: string
          evidence?: Json | null
          id?: string
          link_token_hash?: string | null
          refusal_reason?: string | null
          refused_at?: string | null
          request_id?: string
          signed_at?: string | null
          signer_email?: string
          signer_name?: string | null
          signer_role?: string | null
          signer_user_id?: string | null
          signing_order?: number
          status?: Database["public"]["Enums"]["wonc_signature_status"]
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_signature_participants_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "wonc_signature_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_signature_requests: {
        Row: {
          cancellation_reason: string | null
          cancelled_at: string | null
          completed_at: string | null
          created_at: string
          document_id: string
          document_version: number
          expires_at: string | null
          id: string
          is_sequential: boolean
          metadata: Json
          process_id: string | null
          provider: Database["public"]["Enums"]["wonc_signature_provider"]
          provider_request_id: string | null
          requested_by: string
          status: Database["public"]["Enums"]["wonc_signature_status"]
          updated_at: string
        }
        Insert: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          completed_at?: string | null
          created_at?: string
          document_id: string
          document_version: number
          expires_at?: string | null
          id?: string
          is_sequential?: boolean
          metadata?: Json
          process_id?: string | null
          provider?: Database["public"]["Enums"]["wonc_signature_provider"]
          provider_request_id?: string | null
          requested_by: string
          status?: Database["public"]["Enums"]["wonc_signature_status"]
          updated_at?: string
        }
        Update: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          completed_at?: string | null
          created_at?: string
          document_id?: string
          document_version?: number
          expires_at?: string | null
          id?: string
          is_sequential?: boolean
          metadata?: Json
          process_id?: string | null
          provider?: Database["public"]["Enums"]["wonc_signature_provider"]
          provider_request_id?: string | null
          requested_by?: string
          status?: Database["public"]["Enums"]["wonc_signature_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_signature_requests_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "wonc_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_signature_requests_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "wonc_processes"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_task_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          task_id: string
        }
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          task_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "wonc_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_tasks: {
        Row: {
          assigned_to: string | null
          checklist: Json | null
          completed_at: string | null
          created_at: string
          created_by: string
          description: string | null
          document_id: string | null
          due_at: string | null
          id: string
          priority: Database["public"]["Enums"]["wonc_priority"]
          process_id: string | null
          sla_hours: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["wonc_task_status"]
          title: string
          unit_id: string | null
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          checklist?: Json | null
          completed_at?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          document_id?: string | null
          due_at?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["wonc_priority"]
          process_id?: string | null
          sla_hours?: number | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["wonc_task_status"]
          title: string
          unit_id?: string | null
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          checklist?: Json | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          document_id?: string | null
          due_at?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["wonc_priority"]
          process_id?: string | null
          sla_hours?: number | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["wonc_task_status"]
          title?: string
          unit_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_tasks_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "wonc_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_tasks_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "wonc_processes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_tasks_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_tramitations: {
        Row: {
          acknowledged_at: string | null
          cancellation_reason: string | null
          cancelled_at: string | null
          created_at: string
          deadline_at: string | null
          dispatch_text: string | null
          from_unit_id: string
          from_user_id: string
          id: string
          kind: Database["public"]["Enums"]["wonc_tramitation_kind"]
          metadata: Json
          priority: Database["public"]["Enums"]["wonc_priority"]
          process_id: string
          received_at: string | null
          sent_at: string
          to_unit_id: string | null
          to_user_id: string | null
        }
        Insert: {
          acknowledged_at?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          deadline_at?: string | null
          dispatch_text?: string | null
          from_unit_id: string
          from_user_id: string
          id?: string
          kind: Database["public"]["Enums"]["wonc_tramitation_kind"]
          metadata?: Json
          priority?: Database["public"]["Enums"]["wonc_priority"]
          process_id: string
          received_at?: string | null
          sent_at?: string
          to_unit_id?: string | null
          to_user_id?: string | null
        }
        Update: {
          acknowledged_at?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          deadline_at?: string | null
          dispatch_text?: string | null
          from_unit_id?: string
          from_user_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["wonc_tramitation_kind"]
          metadata?: Json
          priority?: Database["public"]["Enums"]["wonc_priority"]
          process_id?: string
          received_at?: string | null
          sent_at?: string
          to_unit_id?: string | null
          to_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_tramitations_from_unit_id_fkey"
            columns: ["from_unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_tramitations_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "wonc_processes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_tramitations_to_unit_id_fkey"
            columns: ["to_unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_transfer_batch_items: {
        Row: {
          batch_id: string
          id: string
          metadata_id: string
        }
        Insert: {
          batch_id: string
          id?: string
          metadata_id: string
        }
        Update: {
          batch_id?: string
          id?: string
          metadata_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_transfer_batch_items_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "wonc_transfer_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_transfer_batch_items_metadata_id_fkey"
            columns: ["metadata_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_metadata"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_transfer_batches: {
        Row: {
          created_at: string
          created_by: string | null
          destination_unit_id: string | null
          executed_at: string | null
          id: string
          justification: string | null
          origin_unit_id: string | null
          status: Database["public"]["Enums"]["wonc_disposition_batch_status"]
          title: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          destination_unit_id?: string | null
          executed_at?: string | null
          id?: string
          justification?: string | null
          origin_unit_id?: string | null
          status?: Database["public"]["Enums"]["wonc_disposition_batch_status"]
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          destination_unit_id?: string | null
          executed_at?: string | null
          id?: string
          justification?: string | null
          origin_unit_id?: string | null
          status?: Database["public"]["Enums"]["wonc_disposition_batch_status"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_transfer_batches_destination_unit_id_fkey"
            columns: ["destination_unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_transfer_batches_origin_unit_id_fkey"
            columns: ["origin_unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_units: {
        Row: {
          acronym: string | null
          active: boolean
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          parent_id: string | null
          updated_at: string
        }
        Insert: {
          acronym?: string | null
          active?: boolean
          code: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          parent_id?: string | null
          updated_at?: string
        }
        Update: {
          acronym?: string | null
          active?: boolean
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          parent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_units_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_user_units: {
        Row: {
          active: boolean
          expires_at: string | null
          granted_at: string
          granted_by: string | null
          id: string
          is_default: boolean
          role: Database["public"]["Enums"]["wonc_unit_role"]
          unit_id: string
          user_id: string
        }
        Insert: {
          active?: boolean
          expires_at?: string | null
          granted_at?: string
          granted_by?: string | null
          id?: string
          is_default?: boolean
          role: Database["public"]["Enums"]["wonc_unit_role"]
          unit_id: string
          user_id: string
        }
        Update: {
          active?: boolean
          expires_at?: string | null
          granted_at?: string
          granted_by?: string | null
          id?: string
          is_default?: boolean
          role?: Database["public"]["Enums"]["wonc_unit_role"]
          unit_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonc_user_units_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
      youtube_channel_cache: {
        Row: {
          channel_id: string
          channel_title: string | null
          identifier: string
          resolved_at: string
        }
        Insert: {
          channel_id: string
          channel_title?: string | null
          identifier: string
          resolved_at?: string
        }
        Update: {
          channel_id?: string
          channel_title?: string | null
          identifier?: string
          resolved_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      wonc_archival_pending_review: {
        Row: {
          confidence: number | null
          document_id: string | null
          document_title: string | null
          metadata_id: string | null
          object_kind:
            | Database["public"]["Enums"]["wonc_archival_object_kind"]
            | null
          phase: Database["public"]["Enums"]["wonc_archival_phase"] | null
          process_id: string | null
          process_number: string | null
          process_subject: string | null
          queue_id: string | null
          queued_at: string | null
          reason: string | null
          status: string | null
          suggested_class_id: string | null
          suggested_code: string | null
          suggested_name: string | null
          unit_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_archival_metadata_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: true
            referencedRelation: "wonc_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_archival_metadata_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: true
            referencedRelation: "wonc_processes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_archival_metadata_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_legacy_classification_queue_metadata_id_fkey"
            columns: ["metadata_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_metadata"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wonc_legacy_classification_queue_suggested_class_id_fkey"
            columns: ["suggested_class_id"]
            isOneToOne: false
            referencedRelation: "wonc_archival_classes"
            referencedColumns: ["id"]
          },
        ]
      }
      wonc_invites_safe: {
        Row: {
          created_at: string | null
          email: string | null
          expires_at: string | null
          id: string | null
          invited_by: string | null
          last_sent_at: string | null
          message: string | null
          redeemed_at: string | null
          redeemed_by: string | null
          role: Database["public"]["Enums"]["wonc_unit_role"] | null
          status: string | null
          token_hash: string | null
          unit_id: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          expires_at?: string | null
          id?: string | null
          invited_by?: string | null
          last_sent_at?: string | null
          message?: string | null
          redeemed_at?: string | null
          redeemed_by?: string | null
          role?: Database["public"]["Enums"]["wonc_unit_role"] | null
          status?: string | null
          token_hash?: string | null
          unit_id?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          expires_at?: string | null
          id?: string | null
          invited_by?: string | null
          last_sent_at?: string | null
          message?: string | null
          redeemed_at?: string | null
          redeemed_by?: string | null
          role?: Database["public"]["Enums"]["wonc_unit_role"] | null
          status?: string | null
          token_hash?: string | null
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wonc_invites_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "wonc_units"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      can_use_ai: { Args: { _user_id: string }; Returns: boolean }
      classify_wealth: {
        Args: { p_monthly_income_brl: number; p_net_worth_brl: number }
        Returns: Json
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: { Args: never; Returns: undefined }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      get_admin_user_id: { Args: never; Returns: string }
      get_ai_usage_summary: { Args: { _user_id: string }; Returns: Json }
      get_visit_details: { Args: never; Returns: Json }
      get_visit_stats: { Args: never; Returns: Json }
      has_active_subscription: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      jsonb_canonical: { Args: { _j: Json }; Returns: string }
      log_ai_usage: {
        Args: {
          _function_name: string
          _input_tokens: number
          _model: string
          _output_tokens: number
          _user_id: string
        }
        Returns: Json
      }
      log_audit_event: {
        Args: {
          _action: string
          _after?: Json
          _before?: Json
          _entity: string
          _entity_id?: string
          _metadata?: Json
        }
        Returns: number
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      verify_audit_chain: { Args: never; Returns: Json }
      wonc_advance_phases_batch: { Args: never; Returns: Json }
      wonc_archival_compliance_report: {
        Args: { _unit_id?: string }
        Returns: Json
      }
      wonc_batch_add_item: {
        Args: {
          _batch_id: string
          _kind: string
          _metadata_id: string
          _notes?: string
        }
        Returns: string
      }
      wonc_batch_approve: {
        Args: { _batch_id: string; _justification?: string; _kind: string }
        Returns: Json
      }
      wonc_batch_cancel: {
        Args: { _batch_id: string; _kind: string; _reason?: string }
        Returns: Json
      }
      wonc_batch_create: {
        Args: {
          _destination_unit_id?: string
          _justification?: string
          _kind: string
          _title: string
          _unit_id?: string
        }
        Returns: string
      }
      wonc_batch_execute: {
        Args: { _batch_id: string; _kind: string }
        Returns: Json
      }
      wonc_batch_list: {
        Args: { _kind: string }
        Returns: {
          approved_at: string
          created_at: string
          destination_unit_id: string
          executed_at: string
          id: string
          item_count: number
          justification: string
          origin_unit_id: string
          status: string
          title: string
        }[]
      }
      wonc_batch_submit: {
        Args: { _batch_id: string; _kind: string }
        Returns: Json
      }
      wonc_can_see_process: {
        Args: { _process: string; _user: string }
        Returns: boolean
      }
      wonc_change_phase: {
        Args: {
          _justification?: string
          _metadata_id: string
          _to_phase: Database["public"]["Enums"]["wonc_archival_phase"]
        }
        Returns: undefined
      }
      wonc_classify_object: {
        Args: {
          _class_id: string
          _justification?: string
          _kind: Database["public"]["Enums"]["wonc_archival_object_kind"]
          _ref_id: string
        }
        Returns: string
      }
      wonc_compute_retention: { Args: { _metadata_id: string }; Returns: Json }
      wonc_dispatch_signature_folder: {
        Args: { _folder_id: string }
        Returns: Json
      }
      wonc_has_active_delegation: {
        Args: { _delegate: string; _delegator: string; _unit?: string }
        Returns: boolean
      }
      wonc_has_any_archival_role: { Args: { _user: string }; Returns: boolean }
      wonc_has_archival_role: {
        Args: {
          _roles: Database["public"]["Enums"]["wonc_archival_role"][]
          _unit: string
          _user: string
        }
        Returns: boolean
      }
      wonc_has_unit_role: {
        Args: {
          _roles: Database["public"]["Enums"]["wonc_unit_role"][]
          _unit: string
          _user: string
        }
        Returns: boolean
      }
      wonc_is_admin: { Args: { _user: string }; Returns: boolean }
      wonc_is_member: { Args: { _user: string }; Returns: boolean }
      wonc_legacy_approve: {
        Args: { _justification?: string; _queue_id: string }
        Returns: Json
      }
      wonc_legacy_pending_list: {
        Args: { _limit?: number; _status?: string }
        Returns: {
          confidence: number
          metadata_id: string
          object_kind: Database["public"]["Enums"]["wonc_archival_object_kind"]
          process_number: string
          queue_id: string
          queued_at: string
          reason: string
          status: string
          subject: string
          suggested_code: string
          suggested_name: string
        }[]
      }
      wonc_legacy_reject: {
        Args: { _queue_id: string; _reason: string }
        Returns: Json
      }
      wonc_mark_notification_read: { Args: { _id: string }; Returns: undefined }
      wonc_my_units: { Args: { _user: string }; Returns: string[] }
      wonc_next_process_number: { Args: never; Returns: string }
      wonc_receive_tramitation: {
        Args: { _tramitation_id: string }
        Returns: Json
      }
      wonc_redeem_invite_by_token: {
        Args: { _raw_token: string }
        Returns: Json
      }
      wonc_redeem_invites_for_current_user: { Args: never; Returns: Json }
      wonc_register_signature: {
        Args: { _evidence?: Json; _participant_id: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      wonc_archival_access_level:
        | "free"
        | "restricted"
        | "conditional"
        | "legal_basis"
        | "internal_controlled"
        | "unavailable"
      wonc_archival_classification_origin:
        | "inherited"
        | "specific"
        | "manual"
        | "migrated"
        | "provisional"
      wonc_archival_destination: "elimination" | "permanent" | "undefined"
      wonc_archival_event_type:
        | "classified"
        | "reclassified"
        | "retention_applied"
        | "retention_recomputed"
        | "initial_marker_set"
        | "retention_suspended"
        | "retention_resumed"
        | "phase_changed"
        | "sent_to_review"
        | "review_concluded"
        | "added_to_disposition_batch"
        | "disposition_authorized"
        | "disposition_executed"
        | "transferred"
        | "collected"
        | "preservation_recorded"
        | "metadata_changed"
        | "access_restriction_changed"
        | "archival_package_exported"
      wonc_archival_object_kind: "process" | "document"
      wonc_archival_phase:
        | "unclassified"
        | "current"
        | "intermediate"
        | "permanent"
        | "under_review"
        | "in_transfer"
        | "collected"
        | "logically_eliminated"
        | "suspended"
        | "reinforced_preservation"
        | "eligible_for_destination"
      wonc_archival_role:
        | "archival_admin"
        | "archival_classifier"
        | "archival_reviewer"
        | "archival_custodian"
      wonc_disposition_batch_status:
        | "draft"
        | "pending_approval"
        | "approved"
        | "authorized"
        | "executing"
        | "executed"
        | "rejected"
        | "cancelled"
      wonc_doc_kind:
        | "despacho"
        | "parecer"
        | "oficio"
        | "memorando"
        | "nota_tecnica"
        | "minuta"
        | "termo"
        | "relatorio"
        | "planilha"
        | "ata"
        | "anexo"
        | "comunicacao_externa"
        | "formulario"
        | "documento_assinado"
        | "documento_digitalizado"
      wonc_link_kind:
        | "apensado"
        | "anexado"
        | "derivado"
        | "segregado"
        | "relacionado"
        | "absorvido"
      wonc_meeting_status:
        | "agendada"
        | "em_andamento"
        | "concluida"
        | "cancelada"
      wonc_participant_kind:
        | "interessado"
        | "representante"
        | "responsavel"
        | "observador"
        | "signatario"
      wonc_priority: "baixa" | "normal" | "alta" | "urgente" | "critica"
      wonc_process_status:
        | "rascunho"
        | "autuado"
        | "em_tramitacao"
        | "em_analise"
        | "aguardando_externo"
        | "sobrestado"
        | "concluido"
        | "arquivado"
        | "cancelado"
      wonc_retention_initial_event:
        | "creation"
        | "closure"
        | "homologation"
        | "quittance"
        | "end_of_validity"
        | "final_decision"
        | "custom_rule"
        | "workflow_event"
      wonc_secrecy: "publico" | "restrito" | "reservado" | "sigiloso"
      wonc_signature_provider: "internal_link" | "future_govbr"
      wonc_signature_status:
        | "draft"
        | "pending"
        | "sent"
        | "viewed"
        | "in_progress"
        | "partially_signed"
        | "signed"
        | "refused"
        | "expired"
        | "cancelled"
        | "failed"
        | "completed"
      wonc_task_status:
        | "aberta"
        | "em_andamento"
        | "aguardando"
        | "concluida"
        | "cancelada"
      wonc_tramitation_kind:
        | "encaminhamento"
        | "recebimento"
        | "devolucao"
        | "redistribuicao"
        | "sobrestamento"
        | "arquivamento"
        | "reabertura"
        | "ciencia"
        | "encaminhamento_exigencia"
        | "fluxo_paralelo"
      wonc_unit_role:
        | "superadmin"
        | "admin_unidade"
        | "gestor"
        | "coordenador"
        | "assessor"
        | "analista"
        | "servidor"
        | "revisor"
        | "assinante"
        | "auditor"
        | "apoio"
        | "externo"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
      wonc_archival_access_level: [
        "free",
        "restricted",
        "conditional",
        "legal_basis",
        "internal_controlled",
        "unavailable",
      ],
      wonc_archival_classification_origin: [
        "inherited",
        "specific",
        "manual",
        "migrated",
        "provisional",
      ],
      wonc_archival_destination: ["elimination", "permanent", "undefined"],
      wonc_archival_event_type: [
        "classified",
        "reclassified",
        "retention_applied",
        "retention_recomputed",
        "initial_marker_set",
        "retention_suspended",
        "retention_resumed",
        "phase_changed",
        "sent_to_review",
        "review_concluded",
        "added_to_disposition_batch",
        "disposition_authorized",
        "disposition_executed",
        "transferred",
        "collected",
        "preservation_recorded",
        "metadata_changed",
        "access_restriction_changed",
        "archival_package_exported",
      ],
      wonc_archival_object_kind: ["process", "document"],
      wonc_archival_phase: [
        "unclassified",
        "current",
        "intermediate",
        "permanent",
        "under_review",
        "in_transfer",
        "collected",
        "logically_eliminated",
        "suspended",
        "reinforced_preservation",
        "eligible_for_destination",
      ],
      wonc_archival_role: [
        "archival_admin",
        "archival_classifier",
        "archival_reviewer",
        "archival_custodian",
      ],
      wonc_disposition_batch_status: [
        "draft",
        "pending_approval",
        "approved",
        "authorized",
        "executing",
        "executed",
        "rejected",
        "cancelled",
      ],
      wonc_doc_kind: [
        "despacho",
        "parecer",
        "oficio",
        "memorando",
        "nota_tecnica",
        "minuta",
        "termo",
        "relatorio",
        "planilha",
        "ata",
        "anexo",
        "comunicacao_externa",
        "formulario",
        "documento_assinado",
        "documento_digitalizado",
      ],
      wonc_link_kind: [
        "apensado",
        "anexado",
        "derivado",
        "segregado",
        "relacionado",
        "absorvido",
      ],
      wonc_meeting_status: [
        "agendada",
        "em_andamento",
        "concluida",
        "cancelada",
      ],
      wonc_participant_kind: [
        "interessado",
        "representante",
        "responsavel",
        "observador",
        "signatario",
      ],
      wonc_priority: ["baixa", "normal", "alta", "urgente", "critica"],
      wonc_process_status: [
        "rascunho",
        "autuado",
        "em_tramitacao",
        "em_analise",
        "aguardando_externo",
        "sobrestado",
        "concluido",
        "arquivado",
        "cancelado",
      ],
      wonc_retention_initial_event: [
        "creation",
        "closure",
        "homologation",
        "quittance",
        "end_of_validity",
        "final_decision",
        "custom_rule",
        "workflow_event",
      ],
      wonc_secrecy: ["publico", "restrito", "reservado", "sigiloso"],
      wonc_signature_provider: ["internal_link", "future_govbr"],
      wonc_signature_status: [
        "draft",
        "pending",
        "sent",
        "viewed",
        "in_progress",
        "partially_signed",
        "signed",
        "refused",
        "expired",
        "cancelled",
        "failed",
        "completed",
      ],
      wonc_task_status: [
        "aberta",
        "em_andamento",
        "aguardando",
        "concluida",
        "cancelada",
      ],
      wonc_tramitation_kind: [
        "encaminhamento",
        "recebimento",
        "devolucao",
        "redistribuicao",
        "sobrestamento",
        "arquivamento",
        "reabertura",
        "ciencia",
        "encaminhamento_exigencia",
        "fluxo_paralelo",
      ],
      wonc_unit_role: [
        "superadmin",
        "admin_unidade",
        "gestor",
        "coordenador",
        "assessor",
        "analista",
        "servidor",
        "revisor",
        "assinante",
        "auditor",
        "apoio",
        "externo",
      ],
    },
  },
} as const
