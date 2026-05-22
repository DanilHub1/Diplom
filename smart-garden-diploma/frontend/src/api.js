import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_URL = 'http://45.153.68.194:3000';

const getToken = async () => AsyncStorage.getItem('userToken');

export const apiFetch = async (path, options = {}) => {
    const token = await getToken();
    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        },
    });

    const text = await response.text();
    const data = text ? JSON.parse(text) : {};

    if (!response.ok) throw new Error(data.error || 'Ошибка сервера');
    return data;
};

export const apiRegister = (email, password) =>
    apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, agreedToTerms: true }),
    });

export const apiLogin = (email, password) =>
    apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
    });

export const apiGetMe = () => apiFetch('/api/me');

export const apiUpdateMe = (fields) =>
    apiFetch('/api/me', {
        method: 'PUT',
        body: JSON.stringify(fields),
    });

export const apiGetPlants = () => apiFetch('/api/plants');

export const apiGetPlant = (id) => apiFetch(`/api/plants/${id}`);

export const apiCreatePlant = (name, icon, watering_interval) =>
    apiFetch('/api/plants', {
        method: 'POST',
        body: JSON.stringify({ name, icon, watering_interval }),
    });

export const apiUpdatePlant = (id, fields) =>
    apiFetch(`/api/plants/${id}`, {
        method: 'PUT',
        body: JSON.stringify(fields),
    });

export const apiDeletePlant = (id) =>
    apiFetch(`/api/plants/${id}`, { method: 'DELETE' });

export const apiWaterPlant = (id) =>
    apiFetch(`/api/plants/${id}/water`, { method: 'POST' });

export const apiGetNotes = (plant_id) => apiFetch(`/api/notes/${plant_id}`);

export const apiCreateNote = (plant_id, content) =>
    apiFetch('/api/notes', {
        method: 'POST',
        body: JSON.stringify({ plant_id, content }),
    });

export const apiDeleteNote = (id) =>
    apiFetch(`/api/notes/${id}`, { method: 'DELETE' });