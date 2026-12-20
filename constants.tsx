
import React from 'react';
import { ParcelType, ParcelStatus } from './types';

export const PARCEL_TYPES = Object.values(ParcelType);
export const PARCEL_STATUSES = Object.values(ParcelStatus);

export const STATUS_COLORS = {
  [ParcelStatus.IN_PROGRESS]: 'bg-blue-100 text-blue-800 border-blue-200',
  [ParcelStatus.DELIVERED]: 'bg-green-100 text-green-800 border-green-200',
  [ParcelStatus.FAILED]: 'bg-red-100 text-red-800 border-red-200',
};
