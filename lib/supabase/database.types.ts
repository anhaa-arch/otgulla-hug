export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      couples: {
        Row: {
          id: string;
          invite_code_hash: string;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          invite_code_hash: string;
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["couples"]["Insert"]>;
        Relationships: [];
      };
      couple_members: {
        Row: {
          id: string;
          couple_id: string;
          user_id: string;
          display_name: string;
          avatar: string;
          role: "owner" | "member";
          is_active: boolean;
          joined_at: string;
        };
        Insert: {
          id?: string;
          couple_id: string;
          user_id: string;
          display_name: string;
          avatar?: string;
          role?: "owner" | "member";
          is_active?: boolean;
          joined_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["couple_members"]["Insert"]>;
        Relationships: [];
      };
      love_interactions: {
        Row: {
          id: string;
          couple_id: string;
          sender_id: string;
          type: InteractionType;
          message: string | null;
          created_at: string;
          read_at: string | null;
        };
        Insert: {
          id?: string;
          couple_id: string;
          sender_id: string;
          type: InteractionType;
          message?: string | null;
          created_at?: string;
          read_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["love_interactions"]["Insert"]>;
        Relationships: [];
      };
      love_letters: {
        Row: {
          id: string;
          couple_id: string;
          sender_id: string;
          recipient_id: string | null;
          reply_to_id: string | null;
          title: string;
          content: string;
          category: LetterCategoryDb;
          status: "draft" | "sent" | "archived";
          is_read: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          couple_id: string;
          sender_id: string;
          recipient_id?: string | null;
          reply_to_id?: string | null;
          title: string;
          content: string;
          category?: LetterCategoryDb;
          status?: "draft" | "sent" | "archived";
          is_read?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["love_letters"]["Insert"]>;
        Relationships: [];
      };
      teddy_bears: {
        Row: {
          id: string;
          couple_id: string;
          owner_id: string;
          name: string;
          fur_color: string;
          belly_color: string;
          shirt_color: string;
          accessory: "none" | "bow" | "hat" | "glasses" | "scarf";
          accessory_color: string;
          mood: "idle" | "happy" | "hugging" | "blushing" | "sleeping";
          updated_at: string;
        };
        Insert: {
          id?: string;
          couple_id: string;
          owner_id: string;
          name?: string;
          fur_color?: string;
          belly_color?: string;
          shirt_color?: string;
          accessory?: "none" | "bow" | "hat" | "glasses" | "scarf";
          accessory_color?: string;
          mood?: "idle" | "happy" | "hugging" | "blushing" | "sleeping";
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["teddy_bears"]["Insert"]>;
        Relationships: [];
      };
      games: {
        Row: {
          id: string;
          couple_id: string;
          game_type: "xo" | "heart-catcher" | "memory";
          state: Json;
          current_turn_user_id: string | null;
          status: "active" | "finished" | "cancelled";
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          couple_id: string;
          game_type: "xo" | "heart-catcher" | "memory";
          state?: Json;
          current_turn_user_id?: string | null;
          status?: "active" | "finished" | "cancelled";
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["games"]["Insert"]>;
        Relationships: [];
      };
      game_scores: {
        Row: {
          id: string;
          couple_id: string;
          user_id: string;
          game_type: "heart-catcher" | "memory" | "bloom" | "signal";
          score: number;
          detail: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          couple_id: string;
          user_id: string;
          game_type: "heart-catcher" | "memory" | "bloom" | "signal";
          score: number;
          detail?: Json | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["game_scores"]["Insert"]>;
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          endpoint: string;
          subscription: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          endpoint: string;
          subscription: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["push_subscriptions"]["Insert"]>;
        Relationships: [];
      };
      activity_events: {
        Row: {
          id: string;
          couple_id: string;
          actor_id: string | null;
          event_type: string;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          couple_id: string;
          actor_id?: string | null;
          event_type: string;
          metadata?: Json;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["activity_events"]["Insert"]>;
        Relationships: [];
      };
      rate_limits: {
        Row: { key: string; window_start: string; count: number };
        Insert: { key: string; window_start?: string; count?: number };
        Update: Partial<Database["public"]["Tables"]["rate_limits"]["Insert"]>;
        Relationships: [];
      };
      house_presence: {
        Row: {
          couple_id: string;
          user_id: string;
          room: "living" | "music" | "bedroom";
          spot: string;
          activity: "idle" | "watching-tv" | "listening" | "sleeping" | "playing";
          updated_at: string;
        };
        Insert: {
          couple_id: string;
          user_id: string;
          room?: "living" | "music" | "bedroom";
          spot?: string;
          activity?: "idle" | "watching-tv" | "listening" | "sleeping" | "playing";
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["house_presence"]["Insert"]>;
        Relationships: [];
      };
      house_shared: {
        Row: {
          couple_id: string;
          music_url: string | null;
          music_title: string | null;
          activity: Json | null;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          couple_id: string;
          music_url?: string | null;
          music_title?: string | null;
          activity?: Json | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["house_shared"]["Insert"]>;
        Relationships: [];
      };
      gifts: {
        Row: {
          id: string;
          couple_id: string;
          sender_id: string;
          recipient_id: string | null;
          type: "rose" | "teddy" | "cake" | "letter" | "stars";
          message: string;
          opened_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          couple_id: string;
          sender_id: string;
          recipient_id?: string | null;
          type: "rose" | "teddy" | "cake" | "letter" | "stars";
          message?: string;
          opened_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["gifts"]["Insert"]>;
        Relationships: [];
      };
      ring_events: {
        Row: {
          id: string;
          couple_id: string;
          sender_id: string;
          message: string;
          status: "pending" | "accepted" | "dismissed" | "expired";
          created_at: string;
          responded_at: string | null;
        };
        Insert: {
          id?: string;
          couple_id: string;
          sender_id: string;
          message?: string;
          status?: "pending" | "accepted" | "dismissed" | "expired";
          created_at?: string;
          responded_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["ring_events"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_couple_member: { Args: { p_couple_id: string }; Returns: boolean };
      my_couple_ids: { Args: Record<string, never>; Returns: string[] };
      create_couple: {
        Args: { p_display_name: string; p_avatar?: string };
        Returns: { couple_id: string; invite_code: string }[];
      };
      join_couple: {
        Args: { p_invite_code: string; p_display_name: string; p_avatar?: string };
        Returns: string;
      };
      check_rate_limit: {
        Args: { p_key: string; p_max: number; p_window_seconds: number };
        Returns: undefined;
      };
      xo_make_move: {
        Args: { p_game_id: string; p_position: number };
        Returns: Json;
      };
      couple_partner_id: { Args: { p_couple_id: string }; Returns: string };
      rotate_invite_code: { Args: Record<string, never>; Returns: string };
      delete_couple_data: { Args: { p_user_id: string }; Returns: undefined };
      send_ring: { Args: { p_message?: string }; Returns: string };
      respond_ring: { Args: { p_ring_id: string; p_accept: boolean }; Returns: undefined };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type InteractionType =
  | "love"
  | "hug"
  | "kiss"
  | "missyou"
  | "goodnight"
  | "goodmorning"
  | "iloveyou";

export type LetterCategoryDb = "love" | "apology" | "dream" | "memory" | "thankyou" | "other";

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type TableInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
