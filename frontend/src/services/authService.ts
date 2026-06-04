import { apiClient } from './apiClient';
import type { AuthResponse, User } from '../types';

export async function signup(data: { name: string; email: string; password: string }): Promise<AuthResponse> {
  const res = await apiClient.post<AuthResponse>('/auth/signup', data);
  return res.data;
}

export async function login(data: { email: string; password: string }): Promise<AuthResponse> {
  const res = await apiClient.post<AuthResponse>('/auth/login', data);
  return res.data;
}

export async function getCurrentUser(): Promise<User> {
  const res = await apiClient.get<User>('/auth/me');
  return res.data;
}

