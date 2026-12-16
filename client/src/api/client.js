import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000
});

export function getErrorMessage(error) {
  const data = error.response?.data;
  if (data?.message === 'Validation failed' && Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors.map((item) => item.message).join(' ');
  }
  if (data?.message) return data.message;
  return 'Something went wrong. Please try again.';
}

export function getFieldErrors(error) {
  const errors = error.response?.data?.errors;
  const map = {};
  if (!Array.isArray(errors)) return map;
  errors.forEach((item) => {
    if (item.field) map[item.field] = item.message;
  });
  return map;
}

export default api;
