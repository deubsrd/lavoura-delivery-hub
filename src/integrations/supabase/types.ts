export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15";
  };
  public: {
    Tables: {
      compras_estoque: {
        Row: {
          created_at: string;
          data: string;
          id: string;
          item_id: string;
          local: string | null;
          preco_unitario: number | null;
          quantidade: number;
          unidade_id: string;
          usuario_id: string | null;
        };
        Insert: {
          created_at?: string;
          data: string;
          id?: string;
          item_id: string;
          local?: string | null;
          preco_unitario?: number | null;
          quantidade: number;
          unidade_id: string;
          usuario_id?: string | null;
        };
        Update: {
          created_at?: string;
          data?: string;
          id?: string;
          item_id?: string;
          local?: string | null;
          preco_unitario?: number | null;
          quantidade?: number;
          unidade_id?: string;
          usuario_id?: string | null;
        };
        Relationships: [];
      };
      atendentes: {
        Row: {
          created_at: string;
          id: string;
          nome: string;
          role: Database["public"]["Enums"]["atendente_role"];
          unidade_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id: string;
          nome?: string;
          role?: Database["public"]["Enums"]["atendente_role"];
          unidade_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          nome?: string;
          role?: Database["public"]["Enums"]["atendente_role"];
          unidade_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "atendentes_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "delivery_unidades";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "atendentes_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "unidades_publico";
            referencedColumns: ["id"];
          },
        ];
      };
      clientes: {
        Row: {
          cpf: string | null;
          created_at: string;
          id: string;
          nome_completo: string;
          telefone: string;
          ultima_referencia: string | null;
          ultima_referencia_entrega: string | null;
          ultima_rua: string | null;
          ultima_rua_entrega: string | null;
          ultimo_bairro: string | null;
          ultimo_bairro_entrega: string | null;
          ultimo_complemento: string | null;
          ultimo_complemento_entrega: string | null;
          ultimo_mesmo_endereco_entrega: boolean | null;
          ultimo_numero: string | null;
          ultimo_numero_entrega: string | null;
          unidade_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cpf?: string | null;
          created_at?: string;
          id?: string;
          nome_completo: string;
          telefone: string;
          ultima_referencia?: string | null;
          ultima_referencia_entrega?: string | null;
          ultima_rua?: string | null;
          ultima_rua_entrega?: string | null;
          ultimo_bairro?: string | null;
          ultimo_bairro_entrega?: string | null;
          ultimo_complemento?: string | null;
          ultimo_complemento_entrega?: string | null;
          ultimo_mesmo_endereco_entrega?: boolean | null;
          ultimo_numero?: string | null;
          ultimo_numero_entrega?: string | null;
          unidade_id: string;
          updated_at?: string;
        };
        Update: {
          cpf?: string | null;
          created_at?: string;
          id?: string;
          nome_completo?: string;
          telefone?: string;
          ultima_referencia?: string | null;
          ultima_referencia_entrega?: string | null;
          ultima_rua?: string | null;
          ultima_rua_entrega?: string | null;
          ultimo_bairro?: string | null;
          ultimo_bairro_entrega?: string | null;
          ultimo_complemento?: string | null;
          ultimo_complemento_entrega?: string | null;
          ultimo_mesmo_endereco_entrega?: boolean | null;
          ultimo_numero?: string | null;
          ultimo_numero_entrega?: string | null;
          unidade_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "clientes_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "delivery_unidades";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "clientes_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "unidades_publico";
            referencedColumns: ["id"];
          },
        ];
      };
      configuracao_precos: {
        Row: {
          created_at: string;
          id: string;
          unidade_id: string;
          updated_at: string;
          valor_atendente_por_pedido: number;
          valor_lavagem_por_cesto: number;
          valor_secagem_por_cesto: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          unidade_id: string;
          updated_at?: string;
          valor_atendente_por_pedido: number;
          valor_lavagem_por_cesto: number;
          valor_secagem_por_cesto: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          unidade_id?: string;
          updated_at?: string;
          valor_atendente_por_pedido?: number;
          valor_lavagem_por_cesto?: number;
          valor_secagem_por_cesto?: number;
        };
        Relationships: [
          {
            foreignKeyName: "configuracao_precos_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: true;
            referencedRelation: "delivery_unidades";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "configuracao_precos_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: true;
            referencedRelation: "unidades_publico";
            referencedColumns: ["id"];
          },
        ];
      };
      faixas_delivery: {
        Row: {
          created_at: string;
          distancia_ate_km: number;
          id: string;
          unidade_id: string;
          valor: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          distancia_ate_km: number;
          id?: string;
          unidade_id: string;
          valor: number;
        };
        Update: {
          created_at?: string;
          distancia_ate_km?: number;
          id?: string;
          unidade_id?: string;
          valor?: number;
        };
        Relationships: [
          {
            foreignKeyName: "faixas_delivery_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "delivery_unidades";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "faixas_delivery_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "unidades_publico";
            referencedColumns: ["id"];
          },
        ];
      };
      horarios_unidade: {
        Row: {
          ativo: boolean;
          created_at: string;
          dia_semana: number;
          hora_abertura: string;
          hora_fechamento: string;
          id: string;
          unidade_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          created_at?: string;
          dia_semana: number;
          hora_abertura?: string;
          hora_fechamento?: string;
          id?: string;
          unidade_id: string;
          updated_at?: string;
        };
        Update: {
          ativo?: boolean;
          created_at?: string;
          dia_semana?: number;
          hora_abertura?: string;
          hora_fechamento?: string;
          id?: string;
          unidade_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "horarios_unidade_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "delivery_unidades";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "horarios_unidade_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "unidades_publico";
            referencedColumns: ["id"];
          },
        ];
      };
      itens: {
        Row: {
          ativo: boolean;
          categoria: Database["public"]["Enums"]["categoria_item"];
          created_at: string;
          consumo_diario_estimado: number | null;
          custo_unitario: number | null;
          estoque_minimo: number;
          id: string;
          limite_alerta_amarelo_dias: number;
          limite_alerta_vermelho_dias: number;
          nome: string;
          ordem: number;
          unidade_id: string;
          unidade_medida: Database["public"]["Enums"]["unidade_medida_item"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          categoria: Database["public"]["Enums"]["categoria_item"];
          created_at?: string;
          consumo_diario_estimado?: number | null;
          custo_unitario?: number | null;
          estoque_minimo?: number;
          id?: string;
          limite_alerta_amarelo_dias?: number;
          limite_alerta_vermelho_dias?: number;
          ordem?: number;
          nome: string;
          unidade_id: string;
          unidade_medida: Database["public"]["Enums"]["unidade_medida_item"];
          updated_at?: string;
        };
        Update: {
          ativo?: boolean;
          categoria?: Database["public"]["Enums"]["categoria_item"];
          created_at?: string;
          consumo_diario_estimado?: number | null;
          custo_unitario?: number | null;
          estoque_minimo?: number;
          id?: string;
          limite_alerta_amarelo_dias?: number;
          limite_alerta_vermelho_dias?: number;
          ordem?: number;
          nome?: string;
          unidade_id?: string;
          unidade_medida?: Database["public"]["Enums"]["unidade_medida_item"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "itens_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "delivery_unidades";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "itens_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "unidades_publico";
            referencedColumns: ["id"];
          },
        ];
      };
      lancamentos_diarios: {
        Row: {
          created_at: string;
          data: string;
          id: string;
          item_id: string;
          origem: string;
          quantidade: number;
          unidade_id: string;
          updated_at: string;
          usuario_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          data: string;
          id?: string;
          item_id: string;
          origem?: string;
          quantidade: number;
          unidade_id: string;
          updated_at?: string;
          usuario_id?: string | null;
        };
        Update: {
          created_at?: string;
          data?: string;
          id?: string;
          item_id?: string;
          origem?: string;
          quantidade?: number;
          unidade_id?: string;
          updated_at?: string;
          usuario_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lancamentos_diarios_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "itens";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lancamentos_diarios_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "delivery_unidades";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lancamentos_diarios_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "unidades_publico";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lancamentos_diarios_usuario_id_fkey";
            columns: ["usuario_id"];
            isOneToOne: false;
            referencedRelation: "atendentes";
            referencedColumns: ["id"];
          },
        ];
      };
      notificacoes_estoque: {
        Row: {
          created_at: string;
          dias_autonomia: number | null;
          id: string;
          item_id: string;
          resposta: string | null;
          sucesso: boolean;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          dias_autonomia?: number | null;
          id?: string;
          item_id: string;
          resposta?: string | null;
          sucesso: boolean;
        };
        Update: {
          created_at?: string;
          dias_autonomia?: number | null;
          id?: string;
          item_id?: string;
          resposta?: string | null;
          sucesso?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "notificacoes_estoque_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "itens";
            referencedColumns: ["id"];
          },
        ];
      };
      notificacoes_pedido: {
        Row: {
          created_at: string;
          id: string;
          pedido_id: string;
          resposta: string | null;
          status_notificado: Database["public"]["Enums"]["pedido_status"];
          sucesso: boolean;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          pedido_id: string;
          resposta?: string | null;
          status_notificado: Database["public"]["Enums"]["pedido_status"];
          sucesso: boolean;
        };
        Update: {
          created_at?: string;
          id?: string;
          pedido_id?: string;
          resposta?: string | null;
          status_notificado?: Database["public"]["Enums"]["pedido_status"];
          sucesso?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "notificacoes_pedido_pedido_id_fkey";
            columns: ["pedido_id"];
            isOneToOne: false;
            referencedRelation: "pedidos_delivery";
            referencedColumns: ["id"];
          },
        ];
      };
      pedido_status_historico: {
        Row: {
          id: string;
          observacao: string | null;
          pedido_id: string;
          status: Database["public"]["Enums"]["pedido_status"];
          timestamp: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          observacao?: string | null;
          pedido_id: string;
          status: Database["public"]["Enums"]["pedido_status"];
          timestamp?: string;
        };
        Update: {
          id?: string;
          observacao?: string | null;
          pedido_id?: string;
          status?: Database["public"]["Enums"]["pedido_status"];
          timestamp?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pedido_status_historico_pedido_id_fkey";
            columns: ["pedido_id"];
            isOneToOne: false;
            referencedRelation: "pedidos_delivery";
            referencedColumns: ["id"];
          },
        ];
      };
      pedidos_delivery: {
        Row: {
          bairro: string | null;
          bairro_entrega: string | null;
          cancelamento_teste: boolean;
          cliente_id: string | null;
          complemento: string | null;
          complemento_entrega: string | null;
          created_at: string;
          data_entrega_efetiva: string | null;
          data_pedido: string;
          data_prevista_retorno: string | null;
          desconto_descricao: string | null;
          distancia_km: number | null;
          forma_pagamento: string | null;
          horario_coleta: string | null;
          id: string;
          ip_origem: string | null;
          item_id: string | null;
          item_quantidade: number | null;
          mesmo_endereco_entrega: boolean | null;
          motivo_cancelamento: string | null;
          motoboy_nome: string | null;
          nome_completo: string;
          numero: string | null;
          numero_entrega: string | null;
          observacoes: string | null;
          origem: string;
          pedido_fora_do_horario: boolean;
          quantidade_cestos: number;
          referencia: string | null;
          referencia_entrega: string | null;
          rua: string | null;
          rua_entrega: string | null;
          status: Database["public"]["Enums"]["pedido_status"];
          telefone: string;
          tipo_servico: Database["public"]["Enums"]["tipo_servico"];
          unidade_id: string;
          updated_at: string;
          valor_atendente: number | null;
          valor_delivery: number | null;
          valor_desconto: number;
          valor_lavagem: number | null;
          valor_secagem: number | null;
          valor_total: number | null;
          visualizado_em: string | null;
        };
        ComputedFields: never;
        Insert: {
          bairro?: string | null;
          bairro_entrega?: string | null;
          cancelamento_teste?: boolean;
          cliente_id?: string | null;
          complemento?: string | null;
          complemento_entrega?: string | null;
          created_at?: string;
          data_entrega_efetiva?: string | null;
          data_pedido?: string;
          data_prevista_retorno?: string | null;
          desconto_descricao?: string | null;
          distancia_km?: number | null;
          forma_pagamento?: string | null;
          horario_coleta?: string | null;
          id?: string;
          ip_origem?: string | null;
          item_id?: string | null;
          item_quantidade?: number | null;
          mesmo_endereco_entrega?: boolean | null;
          motivo_cancelamento?: string | null;
          motoboy_nome?: string | null;
          nome_completo: string;
          numero?: string | null;
          numero_entrega?: string | null;
          observacoes?: string | null;
          origem?: string;
          pedido_fora_do_horario?: boolean;
          quantidade_cestos?: number;
          referencia?: string | null;
          referencia_entrega?: string | null;
          rua?: string | null;
          rua_entrega?: string | null;
          status?: Database["public"]["Enums"]["pedido_status"];
          telefone: string;
          tipo_servico: Database["public"]["Enums"]["tipo_servico"];
          unidade_id: string;
          updated_at?: string;
          valor_atendente?: number | null;
          valor_delivery?: number | null;
          valor_desconto?: number;
          valor_lavagem?: number | null;
          valor_secagem?: number | null;
          valor_total?: number | null;
          visualizado_em?: string | null;
        };
        Update: {
          bairro?: string | null;
          bairro_entrega?: string | null;
          cancelamento_teste?: boolean;
          cliente_id?: string | null;
          complemento?: string | null;
          complemento_entrega?: string | null;
          created_at?: string;
          data_entrega_efetiva?: string | null;
          data_pedido?: string;
          data_prevista_retorno?: string | null;
          desconto_descricao?: string | null;
          distancia_km?: number | null;
          forma_pagamento?: string | null;
          horario_coleta?: string | null;
          id?: string;
          ip_origem?: string | null;
          item_id?: string | null;
          item_quantidade?: number | null;
          mesmo_endereco_entrega?: boolean | null;
          motivo_cancelamento?: string | null;
          motoboy_nome?: string | null;
          nome_completo?: string;
          numero?: string | null;
          numero_entrega?: string | null;
          observacoes?: string | null;
          origem?: string;
          pedido_fora_do_horario?: boolean;
          quantidade_cestos?: number;
          referencia?: string | null;
          referencia_entrega?: string | null;
          rua?: string | null;
          rua_entrega?: string | null;
          status?: Database["public"]["Enums"]["pedido_status"];
          telefone?: string;
          tipo_servico?: Database["public"]["Enums"]["tipo_servico"];
          unidade_id?: string;
          updated_at?: string;
          valor_atendente?: number | null;
          valor_delivery?: number | null;
          valor_desconto?: number;
          valor_lavagem?: number | null;
          valor_secagem?: number | null;
          valor_total?: number | null;
          visualizado_em?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pedidos_delivery_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pedidos_delivery_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "itens";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pedidos_delivery_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "delivery_unidades";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pedidos_delivery_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "unidades_publico";
            referencedColumns: ["id"];
          },
        ];
      };
      precos_por_horario: {
        Row: {
          created_at: string;
          dia_semana: number;
          hora_fim: string;
          hora_inicio: string;
          id: string;
          unidade_id: string;
          valor_cesto: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          dia_semana: number;
          hora_fim: string;
          hora_inicio: string;
          id?: string;
          unidade_id: string;
          valor_cesto: number;
        };
        Update: {
          created_at?: string;
          dia_semana?: number;
          hora_fim?: string;
          hora_inicio?: string;
          id?: string;
          unidade_id?: string;
          valor_cesto?: number;
        };
        Relationships: [
          {
            foreignKeyName: "precos_por_horario_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "delivery_unidades";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "precos_por_horario_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "unidades_publico";
            referencedColumns: ["id"];
          },
        ];
      };
      promocoes_dia_semana: {
        Row: {
          aplica_em: Database["public"]["Enums"]["aplica_desconto_em"];
          ativo: boolean;
          created_at: string;
          dia_semana: number;
          id: string;
          tipo_desconto: Database["public"]["Enums"]["tipo_desconto"];
          unidade_id: string;
          valor: number;
        };
        ComputedFields: never;
        Insert: {
          aplica_em?: Database["public"]["Enums"]["aplica_desconto_em"];
          ativo?: boolean;
          created_at?: string;
          dia_semana: number;
          id?: string;
          tipo_desconto: Database["public"]["Enums"]["tipo_desconto"];
          unidade_id: string;
          valor: number;
        };
        Update: {
          aplica_em?: Database["public"]["Enums"]["aplica_desconto_em"];
          ativo?: boolean;
          created_at?: string;
          dia_semana?: number;
          id?: string;
          tipo_desconto?: Database["public"]["Enums"]["tipo_desconto"];
          unidade_id?: string;
          valor?: number;
        };
        Relationships: [
          {
            foreignKeyName: "promocoes_dia_semana_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "delivery_unidades";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "promocoes_dia_semana_unidade_id_fkey";
            columns: ["unidade_id"];
            isOneToOne: false;
            referencedRelation: "unidades_publico";
            referencedColumns: ["id"];
          },
        ];
      };
      delivery_solicitacoes_acesso: {
        Row: {
          criado_em: string;
          decidido_em: string | null;
          decidido_por: string | null;
          email: string;
          nome: string;
          status: string;
          unidade_id: string | null;
          user_id: string;
        };
        Insert: {
          criado_em?: string;
          decidido_em?: string | null;
          decidido_por?: string | null;
          email: string;
          nome?: string;
          status?: string;
          unidade_id?: string | null;
          user_id: string;
        };
        Update: {
          criado_em?: string;
          decidido_em?: string | null;
          decidido_por?: string | null;
          email?: string;
          nome?: string;
          status?: string;
          unidade_id?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      delivery_unidades: {
        Row: {
          cidade: string;
          codigo_convite: string;
          created_at: string;
          endereco_completo: string | null;
          hora_abertura: string;
          hora_fechamento: string;
          hora_limite_pedido: string;
          id: string;
          latitude: number | null;
          longitude: number | null;
          midia_propaganda_tipo: string | null;
          midia_propaganda_url: string | null;
          nome: string;
          prazo_padrao_horas: number;
          quantidade_maquinas: number;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          cidade: string;
          codigo_convite?: string;
          created_at?: string;
          endereco_completo?: string | null;
          hora_abertura?: string;
          hora_fechamento?: string;
          hora_limite_pedido?: string;
          id?: string;
          latitude?: number | null;
          longitude?: number | null;
          midia_propaganda_tipo?: string | null;
          midia_propaganda_url?: string | null;
          nome: string;
          prazo_padrao_horas?: number;
          quantidade_maquinas?: number;
          slug: string;
        };
        Update: {
          cidade?: string;
          codigo_convite?: string;
          created_at?: string;
          endereco_completo?: string | null;
          hora_abertura?: string;
          hora_fechamento?: string;
          hora_limite_pedido?: string;
          id?: string;
          latitude?: number | null;
          longitude?: number | null;
          midia_propaganda_tipo?: string | null;
          midia_propaganda_url?: string | null;
          nome?: string;
          prazo_padrao_horas?: number;
          quantidade_maquinas?: number;
          slug?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      unidades_publico: {
        Row: {
          cidade: string | null;
          created_at: string | null;
          hora_abertura: string | null;
          hora_fechamento: string | null;
          hora_limite_pedido: string | null;
          id: string | null;
          midia_propaganda_tipo: string | null;
          midia_propaganda_url: string | null;
          nome: string | null;
          prazo_padrao_horas: number | null;
          slug: string | null;
        };
        ComputedFields: never;
        Insert: {
          cidade?: string | null;
          created_at?: string | null;
          hora_abertura?: string | null;
          hora_fechamento?: string | null;
          hora_limite_pedido?: string | null;
          id?: string | null;
          midia_propaganda_tipo?: string | null;
          midia_propaganda_url?: string | null;
          nome?: string | null;
          prazo_padrao_horas?: number | null;
          slug?: string | null;
        };
        Update: {
          cidade?: string | null;
          created_at?: string | null;
          hora_abertura?: string | null;
          hora_fechamento?: string | null;
          hora_limite_pedido?: string | null;
          id?: string | null;
          midia_propaganda_tipo?: string | null;
          midia_propaganda_url?: string | null;
          nome?: string | null;
          prazo_padrao_horas?: number | null;
          slug?: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      minha_unidade_id: { Args: Record<PropertyKey, never>; Returns: string };
      sou_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      unidade_por_codigo_convite: { Args: { codigo: string }; Returns: string };
    };
    Enums: {
      aplica_desconto_em: "tudo" | "lavagem" | "secagem" | "atendente" | "delivery";
      atendente_role: "atendente" | "admin";
      categoria_item: "limpeza" | "geladeira" | "delivery" | "lavagem" | "cafe";
      pedido_status:
        | "recebido"
        | "motoboy_busca"
        | "processando"
        | "pronto"
        | "motoboy_entrega"
        | "entregue"
        | "cancelado";
      tipo_desconto: "percentual" | "valor_fixo";
      tipo_servico: "busca" | "entrega" | "busca_e_entrega" | "balcao";
      unidade_medida_item: "litro" | "unidade" | "pacote" | "rolo" | "galao" | "caixa" | "metro";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      aplica_desconto_em: ["tudo", "lavagem", "secagem", "atendente", "delivery"],
      atendente_role: ["atendente", "admin"],
      categoria_item: ["limpeza", "geladeira", "delivery", "lavagem", "cafe"],
      pedido_status: [
        "recebido",
        "motoboy_busca",
        "processando",
        "pronto",
        "motoboy_entrega",
        "entregue",
        "cancelado",
      ],
      tipo_desconto: ["percentual", "valor_fixo"],
      tipo_servico: ["busca", "entrega", "busca_e_entrega", "balcao"],
      unidade_medida_item: ["litro", "unidade", "pacote", "rolo", "galao", "caixa", "metro"],
    },
  },
} as const;
