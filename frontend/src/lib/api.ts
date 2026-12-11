import type {
  AuthResponse,
  BookingItem,
  CreateBookingPayload,
  EventFormPayload,
  EventItem,
  ListEventsParams,
  LoginPayload,
  RegisterPayload,
  User,
} from '../types/api';

const TOKEN_STORAGE_KEY = 'stagepass_auth_token';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string[] | undefined>;

  constructor(
    status: number,
    message: string,
    fieldErrors?: Record<string, string[] | undefined>
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

interface RequestOptions extends RequestInit {
  auth?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = false, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);

  if (rest.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers,
    });
  } catch {
    throw new ApiError(0, 'Unable to reach the server. Please check that the backend is running.');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const message =
      (data && typeof data.message === 'string' && data.message) ||
      `Request failed with status ${response.status}`;
    const fieldErrors =
      data && typeof data.errors === 'object' && data.errors !== null
        ? (data.errors as Record<string, string[] | undefined>)
        : undefined;
    throw new ApiError(response.status, message, fieldErrors);
  }

  return data as T;
}

export const authApi = {
  register(payload: RegisterPayload): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(payload: LoginPayload): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  me(): Promise<{ user: User }> {
    return request<{ user: User }>('/api/auth/me', {
      method: 'GET',
      auth: true,
    });
  },
};

export const eventsApi = {
  async list(params: ListEventsParams = {}): Promise<EventItem[]> {
    const query = new URLSearchParams();
    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.venue?.trim()) query.set('venue', params.venue.trim());
    if (params.category?.trim()) query.set('category', params.category.trim());
    const qs = query.toString();
    const res = await request<{ events: EventItem[] }>(`/api/events${qs ? `?${qs}` : ''}`);
    return res.events;
  },
  async getById(id: string): Promise<EventItem> {
    const res = await request<{ event: EventItem }>(`/api/events/${encodeURIComponent(id)}`);
    return res.event;
  },
  async create(payload: EventFormPayload): Promise<EventItem> {
    const res = await request<{ event: EventItem }>('/api/events', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    });
    return res.event;
  },
  async update(id: string, payload: Partial<EventFormPayload>): Promise<EventItem> {
    const res = await request<{ event: EventItem }>(`/api/events/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    });
    return res.event;
  },
  remove(id: string): Promise<void> {
    return request<void>(`/api/events/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};

export const bookingsApi = {
  async create(payload: CreateBookingPayload): Promise<BookingItem> {
    const res = await request<{ booking: BookingItem } | BookingItem>('/api/bookings', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    });
    return 'booking' in res ? res.booking : res;
  },
  async listMy(): Promise<BookingItem[]> {
    const res = await request<{ bookings: BookingItem[] } | BookingItem[]>('/api/bookings/my', {
      method: 'GET',
      auth: true,
    });
    return Array.isArray(res) ? res : res.bookings;
  },
  async cancel(id: string): Promise<BookingItem> {
    const res = await request<{ booking: BookingItem } | BookingItem>(
      `/api/bookings/${encodeURIComponent(id)}/cancel`,
      {
        method: 'PATCH',
        auth: true,
      }
    );
    return 'booking' in res ? res.booking : res;
  },
};
