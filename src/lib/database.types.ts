export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string
          created_at?: string
          updated_at?: string
        }
      }
      entries: {
        Row: {
          id: string
          user_id: string
          title: string
          content: string
          mission_date: string
          category: string
          tags: string[]
          rating: number | null
          lessons_learned: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          content: string
          mission_date: string
          category?: string
          tags?: string[]
          rating?: number | null
          lessons_learned?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          content?: string
          mission_date?: string
          category?: string
          tags?: string[]
          rating?: number | null
          lessons_learned?: string
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}
