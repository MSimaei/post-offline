
export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER'
}

export enum ParcelStatus {
  IN_PROGRESS = 'در جریان',
  DELIVERED = 'تحویل شده',
  FAILED = 'ناموفق'
}

// اضافه کردن اینام نوع مرسوله که در فایل‌های دیگر استفاده شده بود
export enum ParcelType {
  CHEQUE = 'چک',
  RETURNED = 'برگشتی',
  BOTH = 'چک و برگشتی',
  OTHER = 'سایر'
}

export interface ParcelTypeItem {
  id: number;
  name: string;
}

export interface UserAccount {
  username: string;
  role: UserRole;
  password?: string;
}

export interface Recipient {
  name: string;
  addresses: string[];
}

export interface Parcel {
  id: string;
  recipientName: string;
  address: string;
  trackingNumber: string;
  type: string; // به صورت داینامیک از لیست انواع خوانده می‌شود
  sendDate: string;
  status: ParcelStatus;
  deliveryDate?: string;
  description?: string;
}

export interface AuthState {
  isLoggedIn: boolean;
  username: string | null;
  role: UserRole | null;
}