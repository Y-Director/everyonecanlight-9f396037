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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          actor_email: string | null
          category: string
          created_at: string
          entity_id: string | null
          entity_type: string | null
          event: string
          id: string
          metadata: NonNullable<Json>
          notified_emails: string[]
          severity: string
          summary: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          actor_email?: string | null
          category: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          event: string
          id?: string
          metadata?: NonNullable<Json>
          notified_emails?: string[]
          severity?: string
          summary?: string | null
          title: string
        }
        Update: {
          actor_email?: string | null
          category?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          event?: string
          id?: string
          metadata?: NonNullable<Json>
          notified_emails?: string[]
          severity?: string
          summary?: string | null
          title?: string
        }
        Relationships: []
      }
      admin_accounts: {
        Row: {
          created_at: string
          email: string
          id: string
          is_super: boolean
          partner_since: string | null
          sections: string[]
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_super?: boolean
          partner_since?: string | null
          sections?: string[]
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_super?: boolean
          partner_since?: string | null
          sections?: string[]
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      contributor_notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      contributor_posts: {
        Row: {
          author_id: string
          blocks: NonNullable<Json>
          cover_image_url: string | null
          created_at: string
          id: string
          kind: string
          published_at: string | null
          review_note: string | null
          slug: string | null
          status: string
          tags: string[]
          title: string
          updated_at: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          author_id: string
          blocks?: NonNullable<Json>
          cover_image_url?: string | null
          created_at?: string
          id?: string
          kind?: string
          published_at?: string | null
          review_note?: string | null
          slug?: string | null
          status?: string
          tags?: string[]
          title?: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          author_id?: string
          blocks?: NonNullable<Json>
          cover_image_url?: string | null
          created_at?: string
          id?: string
          kind?: string
          published_at?: string | null
          review_note?: string | null
          slug?: string | null
          status?: string
          tags?: string[]
          title?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: []
      }
      contributor_profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string
          email: string | null
          status: string
          suspended_at: string | null
          suspension_reason: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          email?: string | null
          status?: string
          suspended_at?: string | null
          suspension_reason?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          email?: string | null
          status?: string
          suspended_at?: string | null
          suspension_reason?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      course_purchases: {
        Row: {
          amount: number
          course_name: string
          created_at: string
          currency: string
          email: string
          full_name: string | null
          id: string
          purchased_at: string
          reference: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          course_name: string
          created_at?: string
          currency?: string
          email: string
          full_name?: string | null
          id?: string
          purchased_at?: string
          reference?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          course_name?: string
          created_at?: string
          currency?: string
          email?: string
          full_name?: string | null
          id?: string
          purchased_at?: string
          reference?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      discount_codes: {
        Row: {
          active: boolean
          code: string
          created_at: string
          id: string
          once_per_customer: boolean
          percent: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          id?: string
          once_per_customer?: boolean
          percent: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          id?: string
          once_per_customer?: boolean
          percent?: number
          updated_at?: string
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      gafferslab_attempts: {
        Row: {
          correct_count: number
          id: string
          module_id: string
          passed: boolean
          question_ids: string[]
          results: NonNullable<Json>
          score: number
          started_at: string
          status: string
          submitted_at: string | null
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          correct_count?: number
          id?: string
          module_id: string
          passed?: boolean
          question_ids?: string[]
          results?: NonNullable<Json>
          score?: number
          started_at?: string
          status?: string
          submitted_at?: string | null
          total?: number
          user_id: string
        }
        Update: {
          correct_count?: number
          id?: string
          module_id?: string
          passed?: boolean
          question_ids?: string[]
          results?: NonNullable<Json>
          score?: number
          started_at?: string
          status?: string
          submitted_at?: string | null
          total?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gafferslab_attempts_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "gafferslab_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      gafferslab_lesson_progress: {
        Row: {
          completed_at: string
          lesson_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          lesson_id: string
          user_id: string
        }
        Update: {
          completed_at?: string
          lesson_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gafferslab_lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "gafferslab_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      gafferslab_lessons: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          module_id: string
          position: number
          summary: string
          title: string
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          module_id: string
          position?: number
          summary?: string
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          module_id?: string
          position?: number
          summary?: string
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gafferslab_lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "gafferslab_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      gafferslab_members: {
        Row: {
          created_at: string
          email: string
          full_name: string
          motivation: string
          phone: string
          reviewed_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name: string
          motivation?: string
          phone?: string
          reviewed_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          motivation?: string
          phone?: string
          reviewed_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      gafferslab_modules: {
        Row: {
          created_at: string
          id: string
          position: number
          summary: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          position: number
          summary?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          position?: number
          summary?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      gafferslab_questions: {
        Row: {
          accepted_answers: NonNullable<Json>
          active: boolean
          correct_index: number | null
          created_at: string
          id: string
          kind: string
          module_id: string
          options: NonNullable<Json>
          prompt: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_answers?: NonNullable<Json>
          active?: boolean
          correct_index?: number | null
          created_at?: string
          id?: string
          kind: string
          module_id: string
          options?: NonNullable<Json>
          prompt: string
          updated_at?: string
        }
        Update: {
          accepted_answers?: NonNullable<Json>
          active?: boolean
          correct_index?: number | null
          created_at?: string
          id?: string
          kind?: string
          module_id?: string
          options?: NonNullable<Json>
          prompt?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gafferslab_questions_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "gafferslab_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_items: {
        Row: {
          category: string
          created_at: string
          date_added: string
          id: string
          location: string
          manufacturer: string
          name: string
          notes: string | null
          serial_number: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          date_added?: string
          id?: string
          location?: string
          manufacturer?: string
          name: string
          notes?: string | null
          serial_number?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          date_added?: string
          id?: string
          location?: string
          manufacturer?: string
          name?: string
          notes?: string | null
          serial_number?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      light_house_availability: {
        Row: {
          item_id: string
          rented_out: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          item_id: string
          rented_out?: number
          updated_at?: string
        }
        Update: {
          item_id?: string
          rented_out?: number
          updated_at?: string
        }
        Relationships: []
      }
      masterclass_registrations: {
        Row: {
          amount: number
          background: string
          created_at: string
          currency: string
          email: string
          experience: string
          full_name: string
          id: string
          paid_at: string | null
          reference: string
          status: string
          updated_at: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          background: string
          created_at?: string
          currency?: string
          email: string
          experience: string
          full_name: string
          id?: string
          paid_at?: string | null
          reference: string
          status?: string
          updated_at?: string
          whatsapp: string
        }
        Update: {
          amount?: number
          background?: string
          created_at?: string
          currency?: string
          email?: string
          experience?: string
          full_name?: string
          id?: string
          paid_at?: string | null
          reference?: string
          status?: string
          updated_at?: string
          whatsapp?: string
        }
        Relationships: []
      }
      payment_incidents: {
        Row: {
          amount: number
          created_at: string
          currency: string
          customer_notified_at: string | null
          details: string | null
          email: string | null
          full_name: string | null
          id: string
          kind: string
          metadata: NonNullable<Json>
          provider: string
          reference: string
          reservation_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          customer_notified_at?: string | null
          details?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          kind: string
          metadata?: NonNullable<Json>
          provider?: string
          reference: string
          reservation_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          customer_notified_at?: string | null
          details?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          kind?: string
          metadata?: NonNullable<Json>
          provider?: string
          reference?: string
          reservation_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_incidents_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "rental_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      prop_charges: {
        Row: {
          amount: number
          created_at: string
          id: string
          paid_at: string | null
          prop_ids: string[]
          reference: string
          reservation_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          paid_at?: string | null
          prop_ids?: string[]
          reference: string
          reservation_id: string
          status?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          paid_at?: string | null
          prop_ids?: string[]
          reference?: string
          reservation_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "prop_charges_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "rental_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      prop_items: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          name: string
          notes: string | null
          price_naira: number
          reservation_id: string | null
          slug: string
          status: string
          unit_label: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          name: string
          notes?: string | null
          price_naira?: number
          reservation_id?: string | null
          slug: string
          status?: string
          unit_label?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          name?: string
          notes?: string | null
          price_naira?: number
          reservation_id?: string | null
          slug?: string
          status?: string
          unit_label?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prop_items_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "rental_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_amendments: {
        Row: {
          added_items: NonNullable<Json>
          amount: number
          created_at: string
          id: string
          paid_at: string | null
          reference: string
          removed_items: NonNullable<Json>
          reservation_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          added_items?: NonNullable<Json>
          amount?: number
          created_at?: string
          id?: string
          paid_at?: string | null
          reference: string
          removed_items?: NonNullable<Json>
          reservation_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          added_items?: NonNullable<Json>
          amount?: number
          created_at?: string
          id?: string
          paid_at?: string | null
          reference?: string
          removed_items?: NonNullable<Json>
          reservation_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_amendments_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "rental_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_customers: {
        Row: {
          auto_confidence: number | null
          auto_decision: string | null
          created_at: string
          email: string
          email_verified_at: string | null
          full_name: string
          id: string
          id_expiry_date: string | null
          id_extracted: NonNullable<Json>
          id_image_path: string | null
          id_type: string | null
          kyc_status: string
          phone: string
          rejection_reason: string | null
          reviewed_at: string | null
          submitted_at: string | null
          updated_at: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          auto_confidence?: number | null
          auto_decision?: string | null
          created_at?: string
          email: string
          email_verified_at?: string | null
          full_name: string
          id?: string
          id_expiry_date?: string | null
          id_extracted?: NonNullable<Json>
          id_image_path?: string | null
          id_type?: string | null
          kyc_status?: string
          phone: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          submitted_at?: string | null
          updated_at?: string
          verified_at?: string | null
        }
        Update: {
          auto_confidence?: number | null
          auto_decision?: string | null
          created_at?: string
          email?: string
          email_verified_at?: string | null
          full_name?: string
          id?: string
          id_expiry_date?: string | null
          id_extracted?: NonNullable<Json>
          id_image_path?: string | null
          id_type?: string | null
          kyc_status?: string
          phone?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          submitted_at?: string | null
          updated_at?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      rental_otps: {
        Row: {
          attempts: number
          code_hash: string
          consumed_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          phone?: string | null
        }
        Update: {
          attempts?: number
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          phone?: string | null
        }
        Relationships: []
      }
      rental_reservations: {
        Row: {
          amount_paid: number
          booking_code: string | null
          call_time: string
          checked_out_at: string | null
          confirmation_sent_at: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          currency: string
          customer_id: string | null
          damages_notes: string | null
          damages_recorded: boolean
          days: number
          discount_amount: number
          discount_code: string | null
          discount_percent: number
          end_date: string | null
          fulfilment_status: string
          id: string
          items: NonNullable<Json>
          job_outcome: string | null
          location: string
          paid_at: string | null
          props: NonNullable<Json>
          reference: string
          returned_at: string | null
          runner_id: string | null
          start_date: string | null
          status: string
          subtotal: number
          summary_image_path: string | null
          terms_accepted_at: string | null
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          booking_code?: string | null
          call_time: string
          checked_out_at?: string | null
          confirmation_sent_at?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          currency?: string
          customer_id?: string | null
          damages_notes?: string | null
          damages_recorded?: boolean
          days?: number
          discount_amount?: number
          discount_code?: string | null
          discount_percent?: number
          end_date?: string | null
          fulfilment_status?: string
          id?: string
          items?: NonNullable<Json>
          job_outcome?: string | null
          location: string
          paid_at?: string | null
          props?: NonNullable<Json>
          reference: string
          returned_at?: string | null
          runner_id?: string | null
          start_date?: string | null
          status?: string
          subtotal?: number
          summary_image_path?: string | null
          terms_accepted_at?: string | null
          total?: number
          updated_at?: string
        }
        Update: {
          amount_paid?: number
          booking_code?: string | null
          call_time?: string
          checked_out_at?: string | null
          confirmation_sent_at?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          currency?: string
          customer_id?: string | null
          damages_notes?: string | null
          damages_recorded?: boolean
          days?: number
          discount_amount?: number
          discount_code?: string | null
          discount_percent?: number
          end_date?: string | null
          fulfilment_status?: string
          id?: string
          items?: NonNullable<Json>
          job_outcome?: string | null
          location?: string
          paid_at?: string | null
          props?: NonNullable<Json>
          reference?: string
          returned_at?: string | null
          runner_id?: string | null
          start_date?: string | null
          status?: string
          subtotal?: number
          summary_image_path?: string | null
          terms_accepted_at?: string | null
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_reservations_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "rental_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_reservations_runner_id_fkey"
            columns: ["runner_id"]
            isOneToOne: false
            referencedRelation: "runners"
            referencedColumns: ["id"]
          },
        ]
      }
      runners: {
        Row: {
          active: boolean
          avatar_url: string | null
          created_at: string
          id: string
          name: string
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          avatar_url?: string | null
          created_at?: string
          id?: string
          name: string
          phone: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          avatar_url?: string | null
          created_at?: string
          id?: string
          name?: string
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      staff_members: {
        Row: {
          avatar_url: string | null
          created_at: string
          date_joined: string
          email: string
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          full_name: string
          id: string
          is_light_operator: boolean
          phone: string
          position: string
          runner_id: string | null
          status: string
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          date_joined?: string
          email: string
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          full_name: string
          id?: string
          is_light_operator?: boolean
          phone: string
          position?: string
          runner_id?: string | null
          status?: string
          unit?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          date_joined?: string
          email?: string
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          full_name?: string
          id?: string
          is_light_operator?: boolean
          phone?: string
          position?: string
          runner_id?: string | null
          status?: string
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_members_runner_id_fkey"
            columns: ["runner_id"]
            isOneToOne: false
            referencedRelation: "runners"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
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
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
    }
    Views: {
      prop_items_public: {
        Row: {
          id: string | null
          image_url: string | null
          name: string | null
          price_naira: number | null
          slug: string | null
          status: string | null
          unit_label: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
          image_url?: string | null
          name?: string | null
          price_naira?: number | null
          slug?: string | null
          status?: string | null
          unit_label?: string | null
        }
        Update: {
          id?: string | null
          image_url?: string | null
          name?: string | null
          price_naira?: number | null
          slug?: string | null
          status?: string | null
          unit_label?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      contributor_display_name_available: {
        Args: { _exclude_user_id?: string; _name: string }
        Returns: boolean
      }
      contributor_is_active: { Args: { _user_id: string }; Returns: boolean }
      gafferslab_is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      gafferslab_is_member: { Args: { _user_id: string }; Returns: boolean }
      gafferslab_module_unlocked: {
        Args: { _module_id: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_post_view: { Args: { _slug: string }; Returns: undefined }
      is_active_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      rental_next_available: {
        Args: Record<PropertyKey, never>
        Returns: {
          available_from: string
          item_id: string
        }[]
      }
      rental_rented_out_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          item_id: string
          qty: number
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "staff" | "user"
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
      app_role: ["admin", "staff", "user"],
    },
  },
} as const
