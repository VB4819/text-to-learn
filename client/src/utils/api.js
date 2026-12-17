import axios from 'axios';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export const http = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 120_000, // AI generation can take a while
});

/** Turns any axios/network error into a readable message. */
export async function errorMessage(err) {
  if (err?.response) {
    let data = err.response.data;
    // blob responses (audio endpoint) carry JSON errors as a Blob
    if (data instanceof Blob) {
      try {
        data = JSON.parse(await data.text());
      } catch {
        data = null;
      }
    }
    if (data?.error) return data.error;
    return `Request failed (${err.response.status})`;
  }
  if (err?.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
  if (err?.message === 'Network Error') return 'Cannot reach the server. Is the backend running?';
  return err?.message || 'Something went wrong';
}
