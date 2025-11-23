Need to install the following packages:
supabase@2.58.5
Ok to proceed? (y) 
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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      analytics_cache: {
        Row: {
          cache_key: string
          created_at: string | null
          data: Json
          date_range_end: string | null
          date_range_start: string | null
          department: Database["public"]["Enums"]["department_type"] | null
          expires_at: string
          id: string
          last_updated: string | null
          metadata: Json | null
          metric_type: string
          user_id: string | null
        }
        Insert: {
          cache_key: string
          created_at?: string | null
          data: Json
          date_range_end?: string | null
          date_range_start?: string | null
          department?: Database["public"]["Enums"]["department_type"] | null
          expires_at: string
          id?: string
          last_updated?: string | null
          metadata?: Json | null
          metric_type: string
          user_id?: string | null
        }
        Update: {
          cache_key?: string
          created_at?: string | null
          data?: Json
          date_range_end?: string | null
          date_range_start?: string | null
          department?: Database["public"]["Enums"]["department_type"] | null
          expires_at?: string
          id?: string
          last_updated?: string | null
          metadata?: Json | null
          metric_type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "analytics_cache_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analytics_cache_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
        ]
      }
      document: {
        Row: {
          category: Database["public"]["Enums"]["document_category"] | null
          classification_confidence: number | null
          compliance_required: boolean | null
          compliance_status:
            | Database["public"]["Enums"]["compliance_status"]
            | null
          created_at: string | null
          created_by: string
          deleted_at: string | null
          department: Database["public"]["Enums"]["department_type"] | null
          file_hash: string | null
          file_path: string
          file_size: number
          id: string
          is_confidential: boolean | null
          mime_type: string
          next_review_date: string | null
          original_filename: string
          priority_score: number | null
          processing_completed_at: string | null
          processing_metadata: Json | null
          processing_started_at: string | null
          processing_status:
            | Database["public"]["Enums"]["document_status"]
            | null
          retention_period: string | null
          search_vector: unknown
          source_metadata: Json | null
          source_type: string | null
          subcategory: string | null
          tags: string[] | null
          title: string
          updated_at: string | null
          urgency_level: string | null
          visibility: string | null
        }
        Insert: {
          category?: Database["public"]["Enums"]["document_category"] | null
          classification_confidence?: number | null
          compliance_required?: boolean | null
          compliance_status?:
            | Database["public"]["Enums"]["compliance_status"]
            | null
          created_at?: string | null
          created_by: string
          deleted_at?: string | null
          department?: Database["public"]["Enums"]["department_type"] | null
          file_hash?: string | null
          file_path: string
          file_size: number
          id?: string
          is_confidential?: boolean | null
          mime_type: string
          next_review_date?: string | null
          original_filename: string
          priority_score?: number | null
          processing_completed_at?: string | null
          processing_metadata?: Json | null
          processing_started_at?: string | null
          processing_status?:
            | Database["public"]["Enums"]["document_status"]
            | null
          retention_period?: string | null
          search_vector?: unknown
          source_metadata?: Json | null
          source_type?: string | null
          subcategory?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string | null
          urgency_level?: string | null
          visibility?: string | null
        }
        Update: {
          category?: Database["public"]["Enums"]["document_category"] | null
          classification_confidence?: number | null
          compliance_required?: boolean | null
          compliance_status?:
            | Database["public"]["Enums"]["compliance_status"]
            | null
          created_at?: string | null
          created_by?: string
          deleted_at?: string | null
          department?: Database["public"]["Enums"]["department_type"] | null
          file_hash?: string | null
          file_path?: string
          file_size?: number
          id?: string
          is_confidential?: boolean | null
          mime_type?: string
          next_review_date?: string | null
          original_filename?: string
          priority_score?: number | null
          processing_completed_at?: string | null
          processing_metadata?: Json | null
          processing_started_at?: string | null
          processing_status?:
            | Database["public"]["Enums"]["document_status"]
            | null
          retention_period?: string | null
          search_vector?: unknown
          source_metadata?: Json | null
          source_type?: string | null
          subcategory?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string | null
          urgency_level?: string | null
          visibility?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
        ]
      }
      document_access: {
        Row: {
          access_type: string
          created_at: string | null
          document_id: string
          expires_at: string | null
          granted_by: string
          id: string
          is_active: boolean | null
          revoked_at: string | null
          revoked_by: string | null
          user_id: string
        }
        Insert: {
          access_type: string
          created_at?: string | null
          document_id: string
          expires_at?: string | null
          granted_by: string
          id?: string
          is_active?: boolean | null
          revoked_at?: string | null
          revoked_by?: string | null
          user_id: string
        }
        Update: {
          access_type?: string
          created_at?: string | null
          document_id?: string
          expires_at?: string | null
          granted_by?: string
          id?: string
          is_active?: boolean | null
          revoked_at?: string | null
          revoked_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_access_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "active_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_access_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_access_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_access_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "document_access_revoked_by_fkey"
            columns: ["revoked_by"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_access_revoked_by_fkey"
            columns: ["revoked_by"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "document_access_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_access_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
        ]
      }
      document_comment: {
        Row: {
          comment_text: string
          comment_type: string | null
          created_at: string | null
          created_by: string
          deleted_at: string | null
          document_id: string
          id: string
          is_resolved: boolean | null
          mentioned_users: string[] | null
          parent_comment_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          thread_position: number | null
          updated_at: string | null
        }
        Insert: {
          comment_text: string
          comment_type?: string | null
          created_at?: string | null
          created_by: string
          deleted_at?: string | null
          document_id: string
          id?: string
          is_resolved?: boolean | null
          mentioned_users?: string[] | null
          parent_comment_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          thread_position?: number | null
          updated_at?: string | null
        }
        Update: {
          comment_text?: string
          comment_type?: string | null
          created_at?: string | null
          created_by?: string
          deleted_at?: string | null
          document_id?: string
          id?: string
          is_resolved?: boolean | null
          mentioned_users?: string[] | null
          parent_comment_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          thread_position?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_comment_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_comment_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "document_comment_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "active_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_comment_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_comment_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "document_comment"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_comment_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_comment_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
        ]
      }
      document_compliance: {
        Row: {
          assigned_to: string | null
          completion_date: string | null
          compliance_evidence: Json | null
          compliance_status:
            | Database["public"]["Enums"]["compliance_status"]
            | null
          compliance_type: string
          created_at: string | null
          created_by: string
          deadline_date: string | null
          document_id: string
          id: string
          notes: string | null
          regulation_reference: string | null
          regulatory_body: string | null
          reviewer_id: string | null
          updated_at: string | null
        }
        Insert: {
          assigned_to?: string | null
          completion_date?: string | null
          compliance_evidence?: Json | null
          compliance_status?:
            | Database["public"]["Enums"]["compliance_status"]
            | null
          compliance_type: string
          created_at?: string | null
          created_by: string
          deadline_date?: string | null
          document_id: string
          id?: string
          notes?: string | null
          regulation_reference?: string | null
          regulatory_body?: string | null
          reviewer_id?: string | null
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          completion_date?: string | null
          compliance_evidence?: Json | null
          compliance_status?:
            | Database["public"]["Enums"]["compliance_status"]
            | null
          compliance_type?: string
          created_at?: string | null
          created_by?: string
          deadline_date?: string | null
          document_id?: string
          id?: string
          notes?: string | null
          regulation_reference?: string | null
          regulatory_body?: string | null
          reviewer_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_compliance_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_compliance_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "document_compliance_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_compliance_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "document_compliance_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "active_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_compliance_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_compliance_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_compliance_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
        ]
      }
      document_content: {
        Row: {
          action_items: Json | null
          ai_insights: string | null
          created_at: string | null
          detected_deadlines: Json | null
          document_id: string
          extracted_entities: Json | null
          extracted_text: string | null
          id: string
          key_value_pairs: Json | null
          language_detected: string | null
          ocr_confidence: number | null
          page_count: number | null
          processing_quality_score: number | null
          quality_issues: string[] | null
          summary_executive: string | null
          summary_technical: string | null
          updated_at: string | null
        }
        Insert: {
          action_items?: Json | null
          ai_insights?: string | null
          created_at?: string | null
          detected_deadlines?: Json | null
          document_id: string
          extracted_entities?: Json | null
          extracted_text?: string | null
          id?: string
          key_value_pairs?: Json | null
          language_detected?: string | null
          ocr_confidence?: number | null
          page_count?: number | null
          processing_quality_score?: number | null
          quality_issues?: string[] | null
          summary_executive?: string | null
          summary_technical?: string | null
          updated_at?: string | null
        }
        Update: {
          action_items?: Json | null
          ai_insights?: string | null
          created_at?: string | null
          detected_deadlines?: Json | null
          document_id?: string
          extracted_entities?: Json | null
          extracted_text?: string | null
          id?: string
          key_value_pairs?: Json | null
          language_detected?: string | null
          ocr_confidence?: number | null
          page_count?: number | null
          processing_quality_score?: number | null
          quality_issues?: string[] | null
          summary_executive?: string | null
          summary_technical?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_content_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "active_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_content_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document"
            referencedColumns: ["id"]
          },
        ]
      }
      document_version: {
        Row: {
          change_summary: string | null
          change_type: string | null
          created_at: string | null
          created_by: string
          document_id: string
          file_hash: string
          file_path: string
          file_size: number
          id: string
          is_current: boolean | null
          version_metadata: Json | null
          version_number: string
        }
        Insert: {
          change_summary?: string | null
          change_type?: string | null
          created_at?: string | null
          created_by: string
          document_id: string
          file_hash: string
          file_path: string
          file_size: number
          id?: string
          is_current?: boolean | null
          version_metadata?: Json | null
          version_number: string
        }
        Update: {
          change_summary?: string | null
          change_type?: string | null
          created_at?: string | null
          created_by?: string
          document_id?: string
          file_hash?: string
          file_path?: string
          file_size?: number
          id?: string
          is_current?: boolean | null
          version_metadata?: Json | null
          version_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_version_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_version_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "document_version_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "active_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_version_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document"
            referencedColumns: ["id"]
          },
        ]
      }
      notification: {
        Row: {
          action_label: string | null
          action_url: string | null
          created_at: string | null
          created_by: string | null
          delivery_channels: string[] | null
          delivery_status: Json | null
          document_id: string | null
          expires_at: string | null
          id: string
          is_read: boolean | null
          message: string
          notification_type:
            | Database["public"]["Enums"]["notification_type"]
            | null
          read_at: string | null
          related_entity_id: string | null
          related_entity_type: string | null
          scheduled_for: string | null
          title: string
          user_id: string
        }
        Insert: {
          action_label?: string | null
          action_url?: string | null
          created_at?: string | null
          created_by?: string | null
          delivery_channels?: string[] | null
          delivery_status?: Json | null
          document_id?: string | null
          expires_at?: string | null
          id?: string
          is_read?: boolean | null
          message: string
          notification_type?:
            | Database["public"]["Enums"]["notification_type"]
            | null
          read_at?: string | null
          related_entity_id?: string | null
          related_entity_type?: string | null
          scheduled_for?: string | null
          title: string
          user_id: string
        }
        Update: {
          action_label?: string | null
          action_url?: string | null
          created_at?: string | null
          created_by?: string | null
          delivery_channels?: string[] | null
          delivery_status?: Json | null
          document_id?: string | null
          expires_at?: string | null
          id?: string
          is_read?: boolean | null
          message?: string
          notification_type?:
            | Database["public"]["Enums"]["notification_type"]
            | null
          read_at?: string | null
          related_entity_id?: string | null
          related_entity_type?: string | null
          scheduled_for?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "notification_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "active_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
        ]
      }
      processing_job: {
        Row: {
          completed_at: string | null
          created_at: string | null
          current_step: string | null
          document_id: string | null
          error_message: string | null
          id: string
          input_data: Json | null
          job_status: string | null
          job_type: string
          max_retries: number | null
          memory_used_mb: number | null
          output_data: Json | null
          priority: number | null
          processing_time_seconds: number | null
          progress_percent: number | null
          retry_count: number | null
          scheduled_for: string | null
          started_at: string | null
          total_steps: number | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          current_step?: string | null
          document_id?: string | null
          error_message?: string | null
          id?: string
          input_data?: Json | null
          job_status?: string | null
          job_type: string
          max_retries?: number | null
          memory_used_mb?: number | null
          output_data?: Json | null
          priority?: number | null
          processing_time_seconds?: number | null
          progress_percent?: number | null
          retry_count?: number | null
          scheduled_for?: string | null
          started_at?: string | null
          total_steps?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          current_step?: string | null
          document_id?: string | null
          error_message?: string | null
          id?: string
          input_data?: Json | null
          job_status?: string | null
          job_type?: string
          max_retries?: number | null
          memory_used_mb?: number | null
          output_data?: Json | null
          priority?: number | null
          processing_time_seconds?: number | null
          progress_percent?: number | null
          retry_count?: number | null
          scheduled_for?: string | null
          started_at?: string | null
          total_steps?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "processing_job_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "active_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processing_job_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processing_job_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processing_job_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          deleted_at: string | null
          department: Database["public"]["Enums"]["department_type"] | null
          email: string
          email_verified: boolean | null
          employee_id: string | null
          id: string
          is_active: boolean | null
          last_login_at: string | null
          name: string
          phone: string | null
          preferences: Json | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          deleted_at?: string | null
          department?: Database["public"]["Enums"]["department_type"] | null
          email: string
          email_verified?: boolean | null
          employee_id?: string | null
          id?: string
          is_active?: boolean | null
          last_login_at?: string | null
          name: string
          phone?: string | null
          preferences?: Json | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          deleted_at?: string | null
          department?: Database["public"]["Enums"]["department_type"] | null
          email?: string
          email_verified?: boolean | null
          employee_id?: string | null
          id?: string
          is_active?: boolean | null
          last_login_at?: string | null
          name?: string
          phone?: string | null
          preferences?: Json | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string | null
        }
        Relationships: []
      }
      user_activity: {
        Row: {
          activity_date: string | null
          activity_type: Database["public"]["Enums"]["activity_type"]
          created_at: string | null
          description: string
          details: Json | null
          id: string
          ip_address: unknown
          resource_id: string | null
          resource_type: string
          session_id: string | null
          user_agent: string | null
          user_email: string | null
          user_id: string | null
          user_name: string | null
        }
        Insert: {
          activity_date?: string | null
          activity_type: Database["public"]["Enums"]["activity_type"]
          created_at?: string | null
          description: string
          details?: Json | null
          id?: string
          ip_address?: unknown
          resource_id?: string | null
          resource_type: string
          session_id?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
          user_name?: string | null
        }
        Update: {
          activity_date?: string | null
          activity_type?: Database["public"]["Enums"]["activity_type"]
          created_at?: string | null
          description?: string
          details?: Json | null
          id?: string
          ip_address?: unknown
          resource_id?: string | null
          resource_type?: string
          session_id?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
          user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_activity_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_activity_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Views: {
      active_documents: {
        Row: {
          category: Database["public"]["Enums"]["document_category"] | null
          classification_confidence: number | null
          compliance_required: boolean | null
          compliance_status:
            | Database["public"]["Enums"]["compliance_status"]
            | null
          created_at: string | null
          created_by: string | null
          created_by_email: string | null
          created_by_name: string | null
          deleted_at: string | null
          department: Database["public"]["Enums"]["department_type"] | null
          extracted_text: string | null
          file_hash: string | null
          file_path: string | null
          file_size: number | null
          id: string | null
          is_confidential: boolean | null
          mime_type: string | null
          next_review_date: string | null
          original_filename: string | null
          priority_score: number | null
          processing_completed_at: string | null
          processing_metadata: Json | null
          processing_started_at: string | null
          processing_status:
            | Database["public"]["Enums"]["document_status"]
            | null
          retention_period: string | null
          search_vector: unknown
          source_metadata: Json | null
          source_type: string | null
          subcategory: string | null
          summary_executive: string | null
          tags: string[] | null
          title: string | null
          updated_at: string | null
          urgency_level: string | null
          visibility: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_dashboard_stats"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_dashboard_stats: {
        Row: {
          department: Database["public"]["Enums"]["department_type"] | null
          documents_today: number | null
          high_priority_documents: number | null
          pending_documents: number | null
          total_documents: number | null
          unread_notifications: number | null
          user_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      create_audit_log: {
        Args: {
          activity_type_param: Database["public"]["Enums"]["activity_type"]
          description_param: string
          details_param?: Json
          resource_id_param: string
          resource_type_param: string
          user_id_param: string
        }
        Returns: string
      }
      get_document_stats: {
        Args: { date_from?: string; date_to?: string; user_id_param: string }
        Returns: Json
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
    }
    Enums: {
      activity_type:
        | "CREATE"
        | "READ"
        | "UPDATE"
        | "DELETE"
        | "APPROVE"
        | "REJECT"
        | "SHARE"
        | "DOWNLOAD"
        | "COMMENT"
      compliance_status:
        | "PENDING"
        | "COMPLIANT"
        | "NON_COMPLIANT"
        | "OVERDUE"
        | "NEEDS_REVIEW"
      department_type:
        | "OPERATIONS"
        | "ENGINEERING"
        | "MAINTENANCE"
        | "SAFETY"
        | "FINANCE"
        | "HR"
        | "LEGAL"
        | "IT"
        | "PROCUREMENT"
        | "CUSTOMER_RELATIONS"
      document_category:
        | "ENGINEERING"
        | "MAINTENANCE"
        | "SAFETY"
        | "FINANCIAL"
        | "REGULATORY"
        | "HR"
        | "LEGAL"
        | "OPERATIONAL"
      document_status:
        | "PENDING"
        | "PROCESSING"
        | "COMPLETED"
        | "APPROVED"
        | "REJECTED"
        | "DRAFT"
        | "FAILED"
      notification_type:
        | "INFO"
        | "WARNING"
        | "ERROR"
        | "SUCCESS"
        | "URGENT"
        | "DEADLINE_REMINDER"
      user_role:
        | "ADMIN"
        | "MD"
        | "DIRECTOR"
        | "MANAGER"
        | "SUPERVISOR"
        | "ENGINEER"
        | "OFFICER"
        | "STAFF"
        | "CONTRACTOR"
        | "VIEWER"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      activity_type: [
        "CREATE",
        "READ",
        "UPDATE",
        "DELETE",
        "APPROVE",
        "REJECT",
        "SHARE",
        "DOWNLOAD",
        "COMMENT",
      ],
      compliance_status: [
        "PENDING",
        "COMPLIANT",
        "NON_COMPLIANT",
        "OVERDUE",
        "NEEDS_REVIEW",
      ],
      department_type: [
        "OPERATIONS",
        "ENGINEERING",
        "MAINTENANCE",
        "SAFETY",
        "FINANCE",
        "HR",
        "LEGAL",
        "IT",
        "PROCUREMENT",
        "CUSTOMER_RELATIONS",
      ],
      document_category: [
        "ENGINEERING",
        "MAINTENANCE",
        "SAFETY",
        "FINANCIAL",
        "REGULATORY",
        "HR",
        "LEGAL",
        "OPERATIONAL",
      ],
      document_status: [
        "PENDING",
        "PROCESSING",
        "COMPLETED",
        "APPROVED",
        "REJECTED",
        "DRAFT",
        "FAILED",
      ],
      notification_type: [
        "INFO",
        "WARNING",
        "ERROR",
        "SUCCESS",
        "URGENT",
        "DEADLINE_REMINDER",
      ],
      user_role: [
        "ADMIN",
        "MD",
        "DIRECTOR",
        "MANAGER",
        "SUPERVISOR",
        "ENGINEER",
        "OFFICER",
        "STAFF",
        "CONTRACTOR",
        "VIEWER",
      ],
    },
  },
} as const
