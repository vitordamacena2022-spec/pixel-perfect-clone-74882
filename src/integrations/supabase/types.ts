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
      empresas: {
        Row: {
          carnaval: boolean
          cidade: string
          corpus: boolean
          created_at: string
          feriados_extras: Json
          grupo_id: string | null
          id: string
          j_sab: number
          j_sem: number
          j_sex: number
          nome: string
          ocorrencias: Json
          setores: Json
          tol: number
          uf: string
          updated_at: string
        }
        Insert: {
          carnaval?: boolean
          cidade?: string
          corpus?: boolean
          created_at?: string
          feriados_extras?: Json
          grupo_id?: string | null
          id?: string
          j_sab?: number
          j_sem?: number
          j_sex?: number
          nome: string
          ocorrencias?: Json
          setores?: Json
          tol?: number
          uf?: string
          updated_at?: string
        }
        Update: {
          carnaval?: boolean
          cidade?: string
          corpus?: boolean
          created_at?: string
          feriados_extras?: Json
          grupo_id?: string | null
          id?: string
          j_sab?: number
          j_sem?: number
          j_sex?: number
          nome?: string
          ocorrencias?: Json
          setores?: Json
          tol?: number
          uf?: string
          updated_at?: string
        }
        Relationships: []
      }
      fichas: {
        Row: {
          ano: number
          created_at: string
          dias: Json
          empresa_id: string
          fechada_em: string | null
          funcionario_id: string | null
          funcionario_nome: string
          id: string
          jornada: Json
          mes: number
          obs: Json
          setor: string | null
          status: string
          totais: Json | null
          updated_at: string
        }
        Insert: {
          ano: number
          created_at?: string
          dias?: Json
          empresa_id: string
          fechada_em?: string | null
          funcionario_id?: string | null
          funcionario_nome: string
          id?: string
          jornada?: Json
          mes: number
          obs?: Json
          setor?: string | null
          status?: string
          totais?: Json | null
          updated_at?: string
        }
        Update: {
          ano?: number
          created_at?: string
          dias?: Json
          empresa_id?: string
          fechada_em?: string | null
          funcionario_id?: string | null
          funcionario_nome?: string
          id?: string
          jornada?: Json
          mes?: number
          obs?: Json
          setor?: string | null
          status?: string
          totais?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fichas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fichas_funcionario_id_fkey"
            columns: ["funcionario_id"]
            isOneToOne: false
            referencedRelation: "funcionarios"
            referencedColumns: ["id"]
          },
        ]
      }
      funcionarios: {
        Row: {
          admissao: string | null
          created_at: string
          demissao: string | null
          empresa_id: string
          id: string
          j_sab: number
          j_sem: number
          j_sex: number
          nome: string
          salario: number | null
          status: string
          tol: number
          updated_at: string
        }
        Insert: {
          admissao?: string | null
          created_at?: string
          demissao?: string | null
          empresa_id: string
          id?: string
          j_sab?: number
          j_sem?: number
          j_sex?: number
          nome: string
          salario?: number | null
          status?: string
          tol?: number
          updated_at?: string
        }
        Update: {
          admissao?: string | null
          created_at?: string
          demissao?: string | null
          empresa_id?: string
          id?: string
          j_sab?: number
          j_sem?: number
          j_sex?: number
          nome?: string
          salario?: number | null
          status?: string
          tol?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "funcionarios_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      perfis: {
        Row: {
          admin_geral: boolean
          created_at: string
          nome: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_geral?: boolean
          created_at?: string
          nome?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_geral?: boolean
          created_at?: string
          nome?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      grupos: {
        Row: {
          created_at: string
          id: string
          nome: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      filtros_arquivos: {
        Row: {
          created_at: string
          ext: string
          id: string
          modulo: string
          nome: string
          ordem: number
          padrao: boolean
          pasta: string
          periodo: string
          tipo: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          ext?: string
          id?: string
          modulo: string
          nome: string
          ordem?: number
          padrao?: boolean
          pasta?: string
          periodo?: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          ext?: string
          id?: string
          modulo?: string
          nome?: string
          ordem?: number
          padrao?: boolean
          pasta?: string
          periodo?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      rubricas: {
        Row: {
          clt: boolean
          created_at: string
          efeito: string
          id: string
          nome: string
          ordem: number
          updated_at: string
        }
        Insert: {
          clt?: boolean
          created_at?: string
          efeito: string
          id: string
          nome: string
          ordem?: number
          updated_at?: string
        }
        Update: {
          clt?: boolean
          created_at?: string
          efeito?: string
          id?: string
          nome?: string
          ordem?: number
          updated_at?: string
        }
        Relationships: []
      }
      permissoes: {
        Row: {
          created_at: string
          id: string
          modulo: string
          papel: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          modulo: string
          papel: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          modulo?: string
          papel?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin_geral: { Args: { _uid: string }; Returns: boolean }
      papel_no_modulo: {
        Args: { _modulo: string; _uid: string }
        Returns: string
      }
      pode_editar_modulo: {
        Args: { _modulo: string; _uid: string }
        Returns: boolean
      }
      pode_excluir_modulo: {
        Args: { _modulo: string; _uid: string }
        Returns: boolean
      }
      tem_acesso_modulo: {
        Args: { _modulo: string; _uid: string }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
