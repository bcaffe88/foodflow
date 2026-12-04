import type { Request, Response, NextFunction } from "express";
import { isJwtSecretConfigured, verifyToken } from "./jwt";

export interface AuthRequest extends Request {
  user?: {
    userId?: string;
    id?: string;
    email: string;
    role: string;
    tenantId?: string;
  };
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  if (!isJwtSecretConfigured()) {
    return res.status(503).json({ error: "Autenticação temporariamente indisponível." });
  }

  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No token provided" });
  }

  const token = authHeader.substring(7);
  const payload = verifyToken(token);

  if (!payload) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  req.user = {
    userId: payload.userId || payload.id,
    id: payload.id || payload.userId,
    email: payload.email,
    role: payload.role,
    tenantId: payload.tenantId,
  };
  next();
}

export function requireJwtConfiguration(_req: Request, res: Response, next: NextFunction) {
  if (!isJwtSecretConfigured()) {
    return res.status(503).json({ error: "Autenticação temporariamente indisponível." });
  }

  next();
}

export function requireRole(...allowedRoles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }

    next();
  };
}

export function requireTenantAccess(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }

  // Platform admin can access all tenants
  if (req.user.role === "platform_admin") {
    return next();
  }

  // Apenas proprietários vinculados a um restaurante podem acessar as rotas do tenant.
  if (req.user.role !== "restaurant_owner" || !req.user.tenantId) {
    return res.status(403).json({ error: "Conta sem restaurante autorizado" });
  }

  const requestedTenantIds = [
    req.params?.tenantId,
    req.params?.restaurantId,
    req.query?.tenantId,
    req.query?.restaurantId,
    req.body?.tenantId,
    req.body?.restaurantId,
  ].filter((value): value is string => typeof value === "string" && value.length > 0);

  if (requestedTenantIds.some((tenantId) => tenantId !== req.user!.tenantId)) {
    return res.status(403).json({ error: "Acesso negado a outro restaurante" });
  }

  next();
}

export function optionalAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    const payload = verifyToken(token);
    if (payload) {
      req.user = {
        userId: payload.userId || payload.id,
        id: payload.id || payload.userId,
        email: payload.email,
        role: payload.role,
        tenantId: payload.tenantId,
      };
    }
  }

  next();
}
