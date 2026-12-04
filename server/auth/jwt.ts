import jwt from "jsonwebtoken";
import type { User } from "@shared/schema";

const JWT_SECRET_MIN_LENGTH = 32;

export class AuthConfigurationError extends Error {
  constructor() {
    super("Configure JWT_SECRET (ou SESSION_SECRET) com pelo menos 32 caracteres.");
    this.name = "AuthConfigurationError";
  }
}

export function isJwtSecretConfigured(): boolean {
  const configuredSecret = process.env.JWT_SECRET || process.env.SESSION_SECRET;
  return Boolean(configuredSecret && configuredSecret.length >= JWT_SECRET_MIN_LENGTH);
}

function getJwtSecret(): string {
  const configuredSecret = process.env.JWT_SECRET || process.env.SESSION_SECRET;
  if (!configuredSecret || configuredSecret.length < JWT_SECRET_MIN_LENGTH) {
    throw new AuthConfigurationError();
  }
  return configuredSecret;
}

const JWT_EXPIRES_IN = "7d";
const REFRESH_TOKEN_EXPIRES_IN = "30d";

export interface TokenPayload {
  userId?: string; // Compatibilidade com tokens anteriores
  id?: string; // Campo atual
  email: string;
  role: string;
  tenantId?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export function generateTokens(user: Partial<User> & Pick<User, 'id' | 'email' | 'role'>): AuthTokens {
  const secret = getJwtSecret();
  const payload: TokenPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    tenantId: (user as any).tenantId || undefined,
  };

  const accessToken = jwt.sign(payload, secret, {
    expiresIn: JWT_EXPIRES_IN,
  });

  const refreshToken = jwt.sign(payload, secret, {
    expiresIn: REFRESH_TOKEN_EXPIRES_IN,
  });

  return { accessToken, refreshToken };
}

export function verifyToken(token: string): TokenPayload | null {
  // Tokens simulados são aceitos somente fora de produção.
  if (process.env.NODE_ENV !== "production" && token.startsWith("mock_access_token_")) {
    return {
      userId: "wilson-001",
      email: "Wilson@wilsonpizza.com",
      role: "restaurant_owner",
      tenantId: "wilson-001",
    };
  }
  
  try {
    const verified = jwt.verify(token, getJwtSecret());
    if (!verified || typeof verified !== "object") return null;
    const payload = verified as TokenPayload;
    const validRoles = ["customer", "restaurant_owner", "driver", "platform_admin", "kitchen_staff"];
    if (
      typeof (payload.userId || payload.id) !== "string" ||
      typeof payload.email !== "string" ||
      !validRoles.includes(payload.role)
    ) return null;
    return payload;
  } catch (error) {
    return null;
  }
}

export function refreshAccessToken(refreshToken: string): string | null {
  const payload = verifyToken(refreshToken);
  if (!payload) return null;

  const newAccessToken = jwt.sign(payload, getJwtSecret(), {
    expiresIn: JWT_EXPIRES_IN,
  });

  return newAccessToken;
}
