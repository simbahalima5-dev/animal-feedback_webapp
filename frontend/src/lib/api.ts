import axios from 'axios';
import { Animal, Comment, AuthResponse } from '../types';

const getBaseUrl = (): string => {
  let url = (process.env.NEXT_PUBLIC_API_URL || 'https://animal-feedback-webapp.onrender.com/api').trim();
  // Fix protocol typo e.g. "https//domain.com" -> "https://domain.com"
  if (url.startsWith('https//')) {
    url = 'https://' + url.slice(7);
  } else if (url.startsWith('http//')) {
    url = 'http://' + url.slice(6);
  } else if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('/')) {
    url = 'https://' + url;
  }
  // Ensure the base URL ends with /api
  const cleaned = url.replace(/\/+$/, '');
  if (!cleaned.endsWith('/api')) {
    return `${cleaned}/api`;
  }
  return cleaned;
};

const API_BASE_URL = getBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token from localStorage if available
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('fauna_jwt_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// AUTH API
export const authApi = {
  register: async (username: string, password: string, confirmPassword?: string): Promise<AuthResponse> => {
    const cleanUsername = username?.trim();
    if (!cleanUsername || cleanUsername.length < 3) {
      throw new Error('Username must be at least 3 characters long.');
    }
    if (!password || password.length < 4) {
      throw new Error('Password must be at least 4 characters long.');
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      throw new Error('Passwords do not match!');
    }
    const res = await api.post<AuthResponse>('/auth/register', { username: cleanUsername, password, confirmPassword });
    if (res.data.token) {
      localStorage.setItem('fauna_jwt_token', res.data.token);
    }
    return res.data;
  },

  login: async (username: string, password: string): Promise<AuthResponse> => {
    const cleanUsername = username?.trim();
    if (!cleanUsername || !password) {
      throw new Error('Please enter both username and password.');
    }
    const res = await api.post<AuthResponse>('/auth/login', { username: cleanUsername, password });
    if (res.data.token) {
      localStorage.setItem('fauna_jwt_token', res.data.token);
    }
    return res.data;
  }
};

// ANIMALS API
export const animalsApi = {
  getAll: async (category?: string, search?: string): Promise<Animal[]> => {
    const res = await api.get<Animal[]>('/animals', { params: { category, search } });
    return res.data;
  },

  getById: async (id: string): Promise<Animal> => {
    const res = await api.get<Animal>(`/animals/${id}`);
    return res.data;
  },

  create: async (formData: FormData | Partial<Animal>): Promise<Animal> => {
    const res = await api.post<Animal>('/animals', formData, {
      headers: formData instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {}
    });
    return res.data;
  },

  likeAnimal: async (animalId: string): Promise<{ likeCount: number; liked: boolean }> => {
    const res = await api.post<{ likeCount: number; liked: boolean }>(`/animals/${animalId}/like`);
    return res.data;
  }
};

// RATINGS API
export const ratingsApi = {
  rate: async (animalId: string, rating: number): Promise<{ ratingCount: number; ratingSum: number; averageRating: number | null; userRating: number }> => {
    const res = await api.post(`/animals/${animalId}/rate`, { rating });
    return res.data;
  },

  getForAnimal: async (animalId: string): Promise<{ ratingCount: number; ratingSum: number; averageRating: number | null; userRating: number | null }> => {
    const res = await api.get(`/animals/${animalId}/ratings`);
    return res.data;
  }
};

// COMMENTS & FEEDBACK API
export const commentsApi = {
  getAll: async (): Promise<Comment[]> => {
    const res = await api.get<Comment[]>('/comments');
    return res.data;
  },

  getByAnimal: async (animalId: string): Promise<Comment[]> => {
    const res = await api.get<Comment[]>(`/animals/${animalId}/comments`);
    return res.data;
  },

  create: async (animalId: string, payload: { rating?: number; tag: string; text: string; avatarColor?: string }): Promise<Comment> => {
    const res = await api.post<Comment>(`/animals/${animalId}/comments`, payload);
    return res.data;
  },

  update: async (commentId: string, payload: { text: string; tag?: string }): Promise<Comment> => {
    const res = await api.put<Comment>(`/comments/${commentId}`, payload);
    return res.data;
  },

  toggleLike: async (commentId: string): Promise<Comment> => {
    const res = await api.post<Comment>(`/comments/${commentId}/like`);
    return res.data;
  },

  delete: async (commentId: string): Promise<void> => {
    await api.delete(`/comments/${commentId}`);
  }
};

