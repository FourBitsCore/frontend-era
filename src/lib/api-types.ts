export interface ApiSuccess<T> {
  success: true;
  data: T;
  message: string;
}

export interface ApiErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiErrorBody;

export interface Paginated<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CompanySummary {
  id: string;
  code: string;
  name: string;
  isDefault: boolean;
}

export interface UserInfo {
  id: string;
  username: string;
  email: string;
  fullName: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: UserInfo;
  companies: CompanySummary[];
}

export interface MeResponse {
  user: UserInfo;
  companies: CompanySummary[];
  activeCompany: {
    id: string;
    code: string;
    name: string;
  } | null;
  roles: string[];
  permissions: string[];
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}