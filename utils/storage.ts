
import { Parcel, Recipient, AuthState, UserAccount, ParcelTypeItem } from '../types';

const API_URL = '/api';

// مرسوله‌ها
export const fetchParcels = async (): Promise<Parcel[]> => {
    const res = await fetch(`${API_URL}/parcels`);
    return res.json();
};

export const saveParcelApi = async (parcel: Parcel): Promise<void> => {
    await fetch(`${API_URL}/parcels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parcel)
    });
};

export const importParcelsApi = async (data: { parcels: Parcel[], recipients: Recipient[] }): Promise<void> => {
    const res = await fetch(`${API_URL}/parcels/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('خطا در ورود دسته‌جمعی اطلاعات');
};

// گیرندگان
export const fetchRecipients = async (): Promise<Recipient[]> => {
    const res = await fetch(`${API_URL}/recipients`);
    return res.json();
};

export const saveRecipientApi = async (recipient: Recipient): Promise<void> => {
    await fetch(`${API_URL}/recipients`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(recipient)
    });
};

export const deleteRecipientApi = async (name: string): Promise<void> => {
    await fetch(`${API_URL}/recipients/${encodeURIComponent(name)}`, {
        method: 'DELETE'
    });
};

// کاربران
export const fetchUsersApi = async (): Promise<UserAccount[]> => {
    const res = await fetch(`${API_URL}/users`);
    return res.json();
};

export const saveUserApi = async (user: UserAccount): Promise<void> => {
    await fetch(`${API_URL}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user)
    });
};

export const deleteUserApi = async (username: string): Promise<void> => {
    await fetch(`${API_URL}/users/${encodeURIComponent(username)}`, {
        method: 'DELETE'
    });
};

// انواع مرسوله
export const fetchParcelTypesApi = async (): Promise<ParcelTypeItem[]> => {
    const res = await fetch(`${API_URL}/parcel-types`);
    return res.json();
};

export const saveParcelTypeApi = async (name: string): Promise<void> => {
    await fetch(`${API_URL}/parcel-types`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
    });
};

export const deleteParcelTypeApi = async (id: number): Promise<void> => {
    await fetch(`${API_URL}/parcel-types/${id}`, {
        method: 'DELETE'
    });
};

// عملیات سیستم
export const resetDatabaseApi = async (password: string, username: string): Promise<boolean> => {
    const res = await fetch(`${API_URL}/system/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, username })
    });
    const data = await res.json();
    return data.success;
};

// احراز هویت
const AUTH_KEY = 'pms_auth';
export const saveAuth = (auth: AuthState) => localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
export const getAuth = (): AuthState => JSON.parse(localStorage.getItem(AUTH_KEY) || '{"isLoggedIn":false,"username":null,"role":null}');
export const clearAuth = () => localStorage.removeItem(AUTH_KEY);
