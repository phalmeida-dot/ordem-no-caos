/**
 * Catálogo central de módulos — usado pelo PWA modular, paywall e Hub
 */
import {
  Wallet, Receipt, BarChart3, Shield, ShoppingCart, ShoppingBasket,
  Lock, MessageCircle, Newspaper, ClipboardList, Plane, Car, Bike,
  Scale, Heart, Monitor, Rss, Crown, FileSpreadsheet, Building2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface ModuleDef {
  id: string;
  title: string;
  shortName: string;
  description: string;
  path: string;
  icon: LucideIcon;
  themeColor: string;
  premium?: boolean; // requires active subscription (default true except for tutorial/manual)
}

export const MODULES_CATALOG: ModuleDef[] = [
  { id: "ordem-financeira", title: "Ordem Financeira", shortName: "Finanças", description: "Patrimônio, transações, investimentos e família", path: "/ordem-financeira", icon: Wallet, themeColor: "#22c55e" },
  { id: "imposto-renda", title: "Imposto de Renda PRO", shortName: "IR PRO", description: "Vault de documentos, dependentes e simulador IRPF 2025/2026", path: "/imposto-renda", icon: FileSpreadsheet, themeColor: "#16a34a" },
  { id: "tributos-juros", title: "Tributos & Juros", shortName: "Tributos", description: "IRPF, INSS, Selic, CDI e reforma tributária 2026", path: "/tributos-juros", icon: Receipt, themeColor: "#f59e0b" },
  { id: "sinais-liquidez", title: "Sinais de Liquidez", shortName: "Sinais", description: "BTC, ouro, USD, GLS e alocação inteligente", path: "/sinais-liquidez", icon: BarChart3, themeColor: "#8b5cf6" },
  { id: "previdencias", title: "Previdências", shortName: "Previdência", description: "INSS, RPPS, RPC e simulação de aposentadoria", path: "/previdencias", icon: Shield, themeColor: "#0ea5e9" },
  { id: "vault", title: "Vault Seguro", shortName: "Vault", description: "Cofre AES-256 para senhas, cartões e documentos", path: "/vault", icon: Lock, themeColor: "#ef4444" },
  { id: "aquisicoes", title: "Aquisições Racionais", shortName: "Aquisições", description: "À vista vs parcelado com IA fiscal", path: "/aquisicoes", icon: ShoppingCart, themeColor: "#ec4899" },
  { id: "tarefas", title: "Organizador de Tarefas", shortName: "Tarefas", description: "Demandas, prioridades e calendário", path: "/tarefas", icon: ClipboardList, themeColor: "#14b8a6" },
  { id: "lides-processos", title: "Lides & Processos", shortName: "Lides", description: "Acompanhamento processual e documentos jurídicos", path: "/lides-processos", icon: Scale, themeColor: "#a78bfa" },
  { id: "forum", title: "Fórum", shortName: "Fórum", description: "Comunidade ONC", path: "/forum", icon: MessageCircle, themeColor: "#3b82f6" },
  { id: "materias", title: "Matérias sob Demanda", shortName: "Matérias", description: "Pesquisa IA e vídeos especializados", path: "/materias", icon: Newspaper, themeColor: "#f97316" },
  { id: "news-flood", title: "News Flood", shortName: "News", description: "Feed RSS unificado em tempo real", path: "/news-flood", icon: Rss, themeColor: "#eab308" },
  { id: "conselho-mestres", title: "Conselho de Mestres", shortName: "Conselho", description: "Simpósio filosófico com IA", path: "/conselho-mestres", icon: Crown, themeColor: "#d4af37" },
  { id: "viagens", title: "Viagens Inteligentes", shortName: "Viagens", description: "Voos, hotéis e agente de viagem com IA", path: "/viagens", icon: Plane, themeColor: "#06b6d4" },
  { id: "raio-x-auto", title: "Raio-X Automotivo", shortName: "Carros", description: "FIPE, comparador e custos de veículos", path: "/raio-x-automotivo", icon: Car, themeColor: "#dc2626" },
  { id: "raio-x-moto", title: "Raio-X Motociclismo", shortName: "Motos", description: "FIPE motos e reviews especializados", path: "/raio-x-motociclismo", icon: Bike, themeColor: "#f43f5e" },
  { id: "saude", title: "Saúde & Qualidade de Vida", shortName: "Saúde", description: "Big Five, exercícios, nutrição e família", path: "/saude", icon: Heart, themeColor: "#10b981" },
  { id: "eletronicos", title: "Eletrônicos & Informática", shortName: "Eletrônicos", description: "Comparador de preços e reviews", path: "/eletronicos", icon: Monitor, themeColor: "#6366f1" },
  { id: "consumidor-consciente", title: "Consumidor Consciente", shortName: "Consumidor", description: "OCR, comparação e qualidade nutricional", path: "/consumidor-consciente", icon: ShoppingBasket, themeColor: "#84cc16" },
  { id: "wonc", title: "WONC — Sistema Administrativo", shortName: "WONC", description: "Gestão processual institucional, tramitações, documentos e assinaturas", path: "/wonc", icon: Building2, themeColor: "#14b8a6" },
];

export const getModuleById = (id: string) => MODULES_CATALOG.find((m) => m.id === id);
