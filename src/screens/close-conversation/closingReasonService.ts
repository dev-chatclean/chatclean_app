import { apiService } from '@/services/APIService';

// ChatClean (CCV2-115): closing reasons the agent can use, the same list the web asks for (US 16).
export type ClosingReason = {
  id: number;
  name: string;
  askSaleValue: boolean;
};

type ClosingReasonAPI = {
  id: number;
  name: string;
  ask_sale_value: boolean;
};

export const getActiveClosingReasons = async (): Promise<ClosingReason[]> => {
  const { data } = await apiService.get<{ payload: ClosingReasonAPI[] }>('closing_reasons', {
    params: { active: true },
  });
  return data.payload.map(reason => ({
    id: reason.id,
    name: reason.name,
    askSaleValue: reason.ask_sale_value,
  }));
};
