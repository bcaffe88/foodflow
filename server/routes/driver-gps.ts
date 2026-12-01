import type { Express } from "express";
import { authenticate, requireRole, type AuthRequest } from "../auth/middleware";
import { IStorage } from "../storage";

interface DriverLocationData {
  driverId: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: string;
}

// In-memory store for real-time driver locations
const driverLocations = new Map<string, DriverLocationData>();

export function registerDriverGPSRoutes(app: Express, storage: IStorage) {
  // Update driver location
  app.post("/api/driver/location",
    authenticate,
    requireRole("driver"),
    async (req: AuthRequest, res) => {
      try {
        const driverId = req.user!.id || req.user!.userId!;
        const { latitude, longitude, accuracy } = req.body;
        const parsedLatitude = Number(latitude);
        const parsedLongitude = Number(longitude);
        const parsedAccuracy = Number(accuracy ?? 0);
        if (!Number.isFinite(parsedLatitude) || parsedLatitude < -90 || parsedLatitude > 90 ||
            !Number.isFinite(parsedLongitude) || parsedLongitude < -180 || parsedLongitude > 180 ||
            !Number.isFinite(parsedAccuracy) || parsedAccuracy < 0) {
          return res.status(400).json({ error: "Coordenadas de localização inválidas." });
        }

        const locationData: DriverLocationData = {
          driverId,
          latitude: parsedLatitude,
          longitude: parsedLongitude,
          accuracy: parsedAccuracy,
          timestamp: new Date().toISOString(),
        };

        driverLocations.set(driverId, locationData);

        // TODO: Broadcast to WebSocket subscribers
        console.log(`[GPS] Driver ${driverId} at ${latitude}, ${longitude}`);

        res.json({ success: true, location: locationData });
      } catch (error) {
        console.error("GPS location error:", error);
        res.status(500).json({ error: "Failed to update location" });
      }
    }
  );

  // Get driver location (for dispatch/tracking)
  app.get("/api/driver/location/:driverId",
    authenticate,
    async (req: AuthRequest, res) => {
      try {
        const { driverId } = req.params;
        const requesterId = req.user!.userId || req.user!.id;
        const driver = await storage.getUser(driverId);
        if (!driver || driver.role !== "driver") {
          return res.status(404).json({ error: "Localização não encontrada." });
        }
        let authorized = req.user!.role === "platform_admin" ||
          (req.user!.role === "driver" && requesterId === driverId) ||
          (req.user!.role === "restaurant_owner" && req.user!.tenantId === driver.tenantId);
        if (req.user!.role === "customer") {
          const orderId = typeof req.query.orderId === "string" ? req.query.orderId : "";
          const order = orderId ? await storage.getOrder(orderId) : undefined;
          authorized = Boolean(order && order.customerId === requesterId && order.driverId === driverId && order.status === "out_for_delivery");
        }
        if (!authorized) return res.status(403).json({ error: "Você não tem acesso a essa localização." });

        const location = driverLocations.get(driverId);

        if (!location) {
          return res.status(404).json({ error: "Driver location not found" });
        }

        res.json(location);
      } catch (error) {
        console.error("Get location error:", error);
        res.status(500).json({ error: "Failed to get location" });
      }
    }
  );

  // Get all active drivers (for dispatch)
  app.get("/api/dispatch/active-drivers",
    authenticate,
    async (req: AuthRequest, res) => {
      try {
        if (!["platform_admin", "restaurant_owner", "driver"].includes(req.user!.role)) {
          return res.status(403).json({ error: "Você não tem acesso às localizações dos entregadores." });
        }
        const locations = Array.from(driverLocations.values());
        if (req.user!.role === "platform_admin") return res.json(locations);
        if (req.user!.role === "driver") {
          return res.json(locations.filter(location => location.driverId === (req.user!.userId || req.user!.id)));
        }
        const tenantId = req.user!.tenantId;
        if (!tenantId) return res.status(403).json({ error: "Restaurante não associado à sessão." });
        const tenantDrivers = await storage.getUsersByTenant(tenantId);
        const tenantDriverIds = new Set(tenantDrivers.filter(driver => driver.role === "driver").map(driver => driver.id));
        res.json(locations.filter(location => tenantDriverIds.has(location.driverId)));
      } catch (error) {
        console.error("Get active drivers error:", error);
        res.status(500).json({ error: "Failed to get active drivers" });
      }
    }
  );

  // Auto-assign order to nearest driver
  app.post("/api/dispatch/auto-assign",
    authenticate,
    async (req: AuthRequest, res) => {
      try {
        const { orderId, latitude, longitude } = req.body;

        // Find nearest driver
        let nearestDriver = null;
        let minDistance = Infinity;

        driverLocations.forEach((location) => {
          const distance = calculateDistance(
            latitude, longitude,
            location.latitude, location.longitude
          );

          if (distance < minDistance) {
            minDistance = distance;
            nearestDriver = location;
          }
        });

        if (!nearestDriver) {
          return res.status(404).json({ error: "No drivers available" });
        }

        // TODO: Create assignment in database
        console.log(`[Dispatch] Assigned order ${orderId} to driver ${(nearestDriver as any)?.driverId || 'unknown'}`);

        res.json({
          success: true,
          assignedDriver: nearestDriver,
          distance: minDistance,
        });
      } catch (error) {
        console.error("Auto-assign error:", error);
        res.status(500).json({ error: "Failed to assign order" });
      }
    }
  );

  // Get assigned orders for driver
  app.get("/api/driver/assigned-orders",
    authenticate,
    requireRole("driver"),
    async (req: AuthRequest, res) => {
      try {
        const driverId = req.user!.id!;
        
        // TODO: Get from database
        res.json([]);
      } catch (error) {
        console.error("Get assigned orders error:", error);
        res.status(500).json({ error: "Failed to get assigned orders" });
      }
    }
  );
}

/**
 * Calculate distance between two coordinates using Haversine formula
 */
function calculateDistance(
  lat1: number, lon1: number,
  lat2: number, lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
