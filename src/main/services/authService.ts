import crypto from 'crypto';
import { logger } from './logger';

export interface AuthResult {
  success: boolean;
  error?: string;
}

export class AuthService {
  private activeSession: boolean = false;

  // Salted PBKDF2 hash for predefined admin password: Admin@123
  private readonly defaultEmail = 'admin@example.com';
  private readonly defaultSalt = 'khata_offline_salt_2026';
  private readonly defaultHash: string;

  constructor() {
    this.defaultHash = this.hashPassword('Admin@123', this.defaultSalt);
  }

  private hashPassword(password: string, salt: string): string {
    return crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  }

  public login(email: string, password: string): AuthResult {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPass = password || '';

    if (!cleanEmail || !cleanPass) {
      return { success: false, error: 'Please enter both email and password.' };
    }

    if (cleanEmail !== this.defaultEmail) {
      logger.warn(`Failed login attempt for email: ${cleanEmail}`);
      return { success: false, error: 'Invalid email or password.' };
    }

    const computedHash = this.hashPassword(cleanPass, this.defaultSalt);
    const hashMatches = crypto.timingSafeEqual(
      Buffer.from(computedHash, 'hex'),
      Buffer.from(this.defaultHash, 'hex')
    );

    if (!hashMatches) {
      logger.warn(`Failed password attempt for email: ${cleanEmail}`);
      return { success: false, error: 'Invalid email or password.' };
    }

    this.activeSession = true;
    logger.info(`Successful login for admin session`);
    return { success: true };
  }

  public logout(): AuthResult {
    this.activeSession = false;
    logger.info(`Admin logged out successfully`);
    return { success: true };
  }

  public isAuthenticated(): boolean {
    return this.activeSession;
  }
}

export const authService = new AuthService();
