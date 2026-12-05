import { AxiosInstance } from 'axios';

export type MerchandiseInfo = {
  id: number;
  name: string;
  distributable: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  group: string | null;
};

export type DistributionUser = {
  id: number;
  uid: string;
  name: string;
  preferred_first_name: string;
};

export type DistributionProvidedBy = {
  id: number;
  full_name: string;
};

export type DistributionSize = {
  short: string;
  display_name: string;
};

export type Distribution = {
  id: number;
  provided_at: string | null;
  provided_by: DistributionProvidedBy | null;
  provided_via: string | null;
  size: DistributionSize | null;
};

export type DistributionStatusResponse = {
  status: string;
  merchandise: MerchandiseInfo;
  user: DistributionUser;
  distribution: Distribution;
  can_distribute: boolean;
};

export async function getMerchandiseInfo(api: AxiosInstance): Promise<MerchandiseInfo[] | null> {
  try {
    const response = await api.get('/api/v1/merchandise');
    //TODO: Incorporate Sentry
    console.log(response.data);
    const merchandiseInfos: MerchandiseInfo[] = response.data.merchandise;
    return merchandiseInfos;
  } catch (error) {
    //TODO: incorporate logging
    console.error(error);
  }
  return null;
}

export async function getDistributionStatus(
  api: AxiosInstance,
  merchandiseId: number,
  gtid: number,
): Promise<
  { success: true; data: DistributionStatusResponse } | { success: false; error: string }
> {
  try {
    const response = await api.get(`/api/v1/merchandise/${merchandiseId}/distribute/${gtid}`);
    //TODO: Incorporate Sentry
    console.log(response.data);

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    //TODO: incorporate logging
    console.error(error);

    return {
      success: false,
      error: apiErrorMessage(error, 'Unknown error'),
    };
  }
}

export async function distributeMerchandise(
  api: AxiosInstance,
  merchandiseId: number,
  gtid: number,
  providedVia: string,
): Promise<
  { success: true; data: DistributionStatusResponse } | { success: false; error: string }
> {
  try {
    const response = await api.post(`/api/v1/merchandise/${merchandiseId}/distribute/${gtid}`, {
      provided_via: providedVia,
    });

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      error: apiErrorMessage(error, 'Error recording merchandise distribution'),
    };
  }
}

function apiErrorMessage(error: unknown, fallback: string): string {
  if (
    error &&
    typeof error === 'object' &&
    'response' in error &&
    error.response &&
    typeof error.response === 'object' &&
    'data' in error.response &&
    error.response.data &&
    typeof error.response.data === 'object' &&
    'message' in error.response.data &&
    typeof error.response.data.message === 'string'
  ) {
    return error.response.data.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}
