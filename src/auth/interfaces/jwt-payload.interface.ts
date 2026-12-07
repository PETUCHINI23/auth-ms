export type UserRole = 'USER' | 'ADMIN';

export interface JwtPayload {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}
