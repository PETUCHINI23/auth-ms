import { JwtPayload } from './jwt-payload.interface';

export interface JwtTokenPayload extends JwtPayload {
  sub: string;
  iat: number;
  exp: number;
}
