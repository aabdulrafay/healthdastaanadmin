import { AdminRole } from './auth';

export interface AdminAccount {
  id: string;
  name: string;
  fullName?: string;
  email: string;
  role: AdminRole;
  additionalRoles: AdminRole[];
  department: string;
  status: 'active' | 'suspended' | 'deactivated';
  privileges: string[];
  createdAt: string;
  lastLoginAt?: string;
  createdByAdminName?: string;
  phoneNumber?: string;
  phone?: string;
}

export interface CreateAdminPayload {
  fullName?: string;
  name?: string;
  email: string;
  role: AdminRole;
  additionalRoles?: AdminRole[];
  department: string;
  temporaryPassword?: string;
  password?: string;
  privileges?: string[];
  phoneNumber?: string;
  phone?: string;
  isSuperAdmin?: boolean;
}

export interface UpdateAdminPayload {
  fullName?: string;
  name?: string;
  role?: AdminRole;
  additionalRoles?: AdminRole[];
  department?: string;
  status?: 'active' | 'suspended' | 'deactivated';
  privileges?: string[];
  phoneNumber?: string;
  phone?: string;
  isSuperAdmin?: boolean;
}
