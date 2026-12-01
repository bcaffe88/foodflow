import { WebSocketServer, WebSocket } from "ws";
import { Server } from "http";
import { log } from "../logger";
import { verifyToken } from "../auth/jwt";

interface NotificationConnection {
  userId: string;
  userType: string;
  tenantId?: string;
  ws: WebSocket;
  lastPing: number;
}

export class NotificationSocketManager {
  private static instance: NotificationSocketManager;
  private wss?: WebSocketServer;
  private connections = new Map<string, NotificationConnection>();

  private constructor() {
    log("[NotificationSocket] Manager initialized");
  }

  static getInstance(): NotificationSocketManager {
    if (!this.instance) {
      this.instance = new NotificationSocketManager();
    }
    return this.instance;
  }

  initialize(server: Server): void {
    this.wss = new WebSocketServer({ 
      server, 
      path: "/ws",
      handleProtocols: (protocols) => protocols.has("foodflow.v1") ? "foodflow.v1" : false,
      verifyClient: ({ origin, req }, callback) => {
        callback(true);
      }
    });

    // Heartbeat to keep connections alive
    const heartbeat = setInterval(() => {
      this.connections.forEach((conn) => {
        if (conn.ws.readyState === WebSocket.OPEN) {
          conn.ws.ping();
        }
      });
    }, 30000); // Every 30 seconds

    this.wss.on("close", () => {
      clearInterval(heartbeat);
    });

    this.wss.on("connection", (ws: WebSocket, req) => {
      try {
        const url = new URL(req.url || "", "http://localhost");
        const userId = url.searchParams.get("userId");
        const userType = url.searchParams.get("type");
        const requestedTenantId = url.searchParams.get("tenantId") || undefined;
        const protocolHeader = req.headers["sec-websocket-protocol"];
        const offeredProtocols = (Array.isArray(protocolHeader) ? protocolHeader.join(",") : protocolHeader || "")
          .split(",").map((value) => value.trim());
        const tokenProtocol = offeredProtocols.find((value) => value.startsWith("auth."));
        const token = tokenProtocol?.slice("auth.".length);

        log(`[NotificationSocket] Conexão recebida: userId=${userId}, type=${userType}, token=${token ? 'presente' : 'ausente'}`);

        if (!userId || !userType) {
          log(`[NotificationSocket] ❌ Missing params: userId=${userId}, type=${userType}`);
          ws.send(JSON.stringify({ error: "Missing userId or type" }));
          ws.close(1008, "Missing userId or type");
          return;
        }

        const decoded = token ? verifyToken(token) : null;
        const authenticatedUserId = decoded?.userId || decoded?.id;
        if (!decoded || authenticatedUserId !== userId || decoded.role !== userType) {
          log(`[NotificationSocket] Conexão recusada: token ausente, inválido ou incompatível com usuário/papel.`);
          ws.close(1008, "Autenticação inválida");
          return;
        }

        const tenantId = decoded.tenantId;
        if (decoded.role !== "platform_admin" && requestedTenantId && requestedTenantId !== tenantId) {
          log(`[NotificationSocket] Conexão recusada: tenant informado não corresponde ao token.`);
          ws.close(1008, "Restaurante incompatível");
          return;
        }

        const connectionId = `${userId}-${userType}`;
        this.connections.set(connectionId, {
          userId,
          userType,
          tenantId,
          ws,
          lastPing: Date.now(),
        });

        log(`[NotificationSocket] ✅ Connection established: ${connectionId} (total: ${this.connections.size})`);

        ws.on("message", async (data: string) => {
          try {
            const message = JSON.parse(data);
            this.handleMessage(ws, message, connectionId);
          } catch (error) {
            log(`[NotificationSocket] Message parse error: ${error}`);
          }
        });

        ws.on("pong", () => {
          const conn = this.connections.get(connectionId);
          if (conn) {
            conn.lastPing = Date.now();
          }
        });

        ws.on("close", () => {
          this.handleDisconnect(connectionId);
        });

        ws.on("error", (error) => {
          log(`[NotificationSocket] Error on ${connectionId}: ${error}`);
        });

        // Send connection confirmation
        ws.send(JSON.stringify({ action: "connected", userId, userType, tenantId }));
      } catch (error) {
        log(`[NotificationSocket] Connection error: ${error}`);
        ws.close(1011, "Internal server error");
      }
    });

    log("[NotificationSocket] WebSocket server initialized on /ws");
  }

  private handleMessage(ws: WebSocket, message: any, connectionId: string): void {
    const { action } = message;

    switch (action) {
      case "ping":
        ws.send(JSON.stringify({ action: "pong" }));
        break;
      default:
        log(`[NotificationSocket] Unknown action: ${action}`);
    }
  }

  private handleDisconnect(connectionId: string): void {
    this.connections.delete(connectionId);
    log(`[NotificationSocket] Connection closed: ${connectionId}`);
  }

  // Broadcast notification to specific user
  sendNotification(userId: string, userType: string, notification: any): void {
    const connectionId = `${userId}-${userType}`;
    const conn = this.connections.get(connectionId);

    if (conn && conn.ws.readyState === WebSocket.OPEN) {
      conn.ws.send(JSON.stringify(notification));
      log(`[NotificationSocket] Notification sent to ${connectionId}`);
    }
  }

  // Broadcast to all users of a type
  broadcastByType(userType: string, notification: any): void {
    let count = 0;
    this.connections.forEach((conn) => {
      if (conn.userType === userType && conn.ws.readyState === WebSocket.OPEN) {
        conn.ws.send(JSON.stringify(notification));
        count++;
      }
    });
    log(`[NotificationSocket] Broadcasted to ${count} ${userType}s`);
  }

  // Broadcast to tenant
  broadcastByTenant(tenantId: string, notification: any): void {
    let count = 0;
    this.connections.forEach((conn) => {
      if (conn.tenantId === tenantId && conn.ws.readyState === WebSocket.OPEN) {
        conn.ws.send(JSON.stringify(notification));
        count++;
      }
    });
    log(`[NotificationSocket] Broadcasted to ${count} users in tenant ${tenantId}`);
  }

  getConnectionsCount(): number {
    return this.connections.size;
  }
}

export const notificationSocketManager = NotificationSocketManager.getInstance();
