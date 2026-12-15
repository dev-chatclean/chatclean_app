import { apiService } from '@/services/APIService';
import type { AccountScopedRequestConfig } from '@/services/APIService';

import type { AgentOption, Deal, DealInput, Pipeline, Product } from './pipelineTypes';

// Accounts without the CRM answer 403/404; the tab then shows its "no CRM" state.
const QUIET: AccountScopedRequestConfig = { quietStatuses: [403, 404] };
// Stage rules (required date, product, reason...) answer 422 with a message the screen shows.
const RULES: AccountScopedRequestConfig = { quietStatuses: [422] };

export const serverMessage = (error: unknown) =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message;

export const fetchPipelines = async () => {
  const { data } = await apiService.get<{ payload: Pipeline[] }>('crm/pipelines', QUIET);
  return data.payload;
};

// view=all also brings deals closed more than 30 days ago, so date filters see every deal.
export const fetchDeals = async (pipelineId: number) => {
  const { data } = await apiService.get<{ payload: Deal[] }>('crm/deals', {
    params: { pipeline_id: pipelineId, view: 'all' },
  });
  return data.payload;
};

export const fetchDeal = async (dealId: number) => {
  const { data } = await apiService.get<Deal>(`crm/deals/${dealId}`);
  return data;
};

export const createDeal = async (deal: DealInput) => {
  const { data } = await apiService.post<Deal>('crm/deals', { deal }, RULES);
  return data;
};

export const updateDeal = async (
  dealId: number,
  deal: Partial<DealInput> & { close_reason?: string },
) => {
  const { data } = await apiService.put<Deal>(`crm/deals/${dealId}`, { deal }, RULES);
  return data;
};

export const fetchProducts = async () => {
  const { data } = await apiService.get<{ payload: Product[] }>('crm/products', QUIET);
  return data.payload.filter(product => product.active);
};

export const fetchAgents = async (): Promise<AgentOption[]> => {
  const { data } =
    await apiService.get<{ id: number; available_name?: string; name: string }[]>('agents');
  return data.map(agent => ({ id: agent.id, name: agent.available_name || agent.name }));
};
