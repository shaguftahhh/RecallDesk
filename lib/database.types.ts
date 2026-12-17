export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Customer = {
  id: string;
  owner_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type Conversation = {
  id: string;
  owner_id: string;
  customer_id: string;
  subject: string;
  status: "open" | "pending" | "resolved" | "closed";
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
};

type Message = {
  id: string;
  owner_id: string;
  conversation_id: string;
  sender_role: "customer" | "agent" | "system";
  body: string;
  delivery_status: "pending" | "sent" | "failed";
  created_at: string;
  updated_at: string;
};

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      rd_customers: Table<Customer, Pick<Customer, "full_name"> & Partial<Omit<Customer, "id" | "owner_id" | "created_at" | "updated_at" | "full_name">>, Partial<Customer>>;
      rd_conversations: Table<Conversation, Pick<Conversation, "customer_id"> & Partial<Omit<Conversation, "id" | "owner_id" | "created_at" | "updated_at" | "customer_id">>, Partial<Conversation>>;
      rd_messages: Table<Message, Pick<Message, "conversation_id" | "sender_role" | "body"> & Partial<Omit<Message, "id" | "owner_id" | "created_at" | "updated_at" | "conversation_id" | "sender_role" | "body">>, Partial<Message>>;
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type CustomerRecord = Database["public"]["Tables"]["rd_customers"]["Row"];
export type ConversationRecord = Database["public"]["Tables"]["rd_conversations"]["Row"];
export type MessageRecord = Database["public"]["Tables"]["rd_messages"]["Row"];
