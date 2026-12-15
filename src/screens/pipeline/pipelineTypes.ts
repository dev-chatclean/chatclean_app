// ChatClean (CCV2-120): shapes returned by the CRM API (api/v1/accounts/:id/crm/...).

export type DealStatus = 'open' | 'won' | 'lost';
export type StageType = 'initial' | 'regular' | 'won' | 'lost';

export interface Stage {
  id: number;
  name: string;
  stage_type: StageType;
  color: string;
  position: number;
}

export interface Pipeline {
  id: number;
  name: string;
  is_default: boolean;
  pipeline_type: string;
  stages: Stage[];
}

export interface DealProduct {
  id: number;
  product_id: number;
  name: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface Deal {
  id: number;
  number: number;
  title: string | null;
  display_name: string;
  value: number;
  status: DealStatus;
  pipeline_id: number;
  stage_id: number;
  stage_name: string;
  stage_color: string;
  expected_close_date: string | null;
  notes: string | null;
  close_reason: string | null;
  stage_entered_at: number;
  closed_at: number | null;
  created_at: number;
  products: DealProduct[];
  next_activity: { id: number; title: string; due_at: number } | null;
  conversation: { display_id: number; inbox_name: string } | null;
  contact: { id: number; name: string | null; phone_number: string | null } | null;
  company: { id: number; name: string } | null;
  assignee: { id: number; name: string; thumbnail: string | null };
}

export interface Product {
  id: number;
  name: string;
  price: number;
  active: boolean;
}

export interface AgentOption {
  id: number;
  name: string;
}

export interface DealInput {
  title: string;
  stage_id: number;
  contact_id: number | null;
  assignee_id: number;
  notes: string;
  value: number;
  expected_close_date: string | null;
  deal_products_attributes: { product_id: number; quantity: number; unit_price: number }[];
}

export type DateField = 'created_at' | 'closed_at' | 'expected_close_date';

export interface BoardFilters {
  search: string;
  status: DealStatus | 'all';
  assigneeId: number;
  stageId: number;
  dateField: DateField;
  from: string | null;
  to: string | null;
}
