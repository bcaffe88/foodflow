import { 
  type Tenant, type InsertTenant,
  type User, type InsertUser,
  type Category, type InsertCategory,
  type Product, type InsertProduct,
  type Order, type InsertOrder,
  type OrderItem, type InsertOrderItem,
  type Payment, type InsertPayment,
  type Commission, type InsertCommission,
  type CustomerProfile, type InsertCustomerProfile,
  type DriverProfile, type InsertDriverProfile,
  type DriverAssignment, type InsertDriverAssignment,
  type DailyMetric, type InsertDailyMetric,
  type Rating, type InsertRating,
  type Promotion, type InsertPromotion,
  type TenantIntegration, type InsertTenantIntegration,
  type KitchenStaff, type InsertKitchenStaff,
  tenants, users, categories, products, orders, orderItems, payments, commissions,
  customerProfiles, driverProfiles, driverAssignments, dailyMetrics, ratings, promotions,
  tenantIntegrations, kitchenStaff,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql, gte, lte, inArray, isNull } from "drizzle-orm";
import { memStorage } from "./mem-storage";
import { nanoid } from "nanoid";

export interface IStorage {
  // Tenants
  createTenant(tenant: InsertTenant): Promise<Tenant>;
  getTenant(id: string): Promise<Tenant | undefined>;
  getTenantBySlug(slug: string): Promise<Tenant | undefined>;
  getAllTenants(): Promise<Tenant[]>;
  updateTenant(id: string, data: Partial<InsertTenant>): Promise<Tenant | undefined>;

  // Users
  createUser(user: InsertUser): Promise<User>;
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUsersByRole(role: string): Promise<User[]>;
  getUsersByTenant(tenantId: string): Promise<User[]>;

  // Customer Profiles
  createCustomerProfile(profile: InsertCustomerProfile): Promise<CustomerProfile>;
  getCustomerProfile(userId: string): Promise<CustomerProfile | undefined>;
  updateCustomerProfile(userId: string, data: Partial<InsertCustomerProfile>): Promise<CustomerProfile | undefined>;

  // Driver Profiles
  createDriverProfile(profile: InsertDriverProfile): Promise<DriverProfile>;
  getDriverProfile(userId: string): Promise<DriverProfile | undefined>;
  getAvailableDrivers(): Promise<DriverProfile[]>;
  updateDriverStatus(userId: string, status: string): Promise<DriverProfile | undefined>;
  updateDriverLocation(userId: string, latitude: number, longitude: number): Promise<void>;
  getActiveDriversLocations(tenantId: string): Promise<any[]>;
  getAvailableOrdersByTenant(tenantId: string, status: string): Promise<Order[]>;

  // Categories
  createCategory(category: InsertCategory): Promise<Category>;
  getCategoriesByTenant(tenantId: string): Promise<Category[]>;
  deleteCategory(id: string): Promise<void>;

  // Products
  createProduct(product: InsertProduct): Promise<Product>;
  getProduct(id: string): Promise<Product | undefined>;
  getProductsByTenant(tenantId: string): Promise<Product[]>;
  getProductsByCategory(categoryId: string): Promise<Product[]>;
  updateProduct(id: string, data: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<void>;

  // Orders
  createOrder(order: InsertOrder): Promise<Order>;
  getOrder(id: string): Promise<Order | undefined>;
  getOrdersByTenant(tenantId: string): Promise<Order[]>;
  getOrdersByCustomer(customerId: string): Promise<Order[]>;
  getOrdersByDriver(driverId: string): Promise<Order[]>;
  getOrdersByCustomerPhone(phone: string, tenantId: string): Promise<Order[]>;
  getPendingOrdersByTenant(tenantId: string): Promise<Order[]>;
  updateOrderStatus(id: string, status: string): Promise<Order | undefined>;
  assignDriver(orderId: string, driverId: string): Promise<Order | undefined>;
  updateOrderAddress(id: string, customerId: string, data: Partial<Pick<InsertOrder, "deliveryAddress" | "addressLatitude" | "addressLongitude" | "addressReference">>): Promise<Order | undefined>;
  completeDriverDelivery(orderId: string, driverId: string, tenantId: string): Promise<Order | undefined>;
  createOrderWithTransaction(orderData: InsertOrder, paymentData?: InsertPayment, itemsData?: InsertOrderItem[], commissionData?: InsertCommission): Promise<{ order: Order; payment?: Payment; items?: OrderItem[]; commission?: Commission }>;

  // Order Items
  createOrderItem(item: InsertOrderItem): Promise<OrderItem>;
  getOrderItems(orderId: string): Promise<OrderItem[]>;

  // Payments
  createPayment(payment: InsertPayment): Promise<Payment>;
  getPaymentByOrder(orderId: string): Promise<Payment | undefined>;
  getPaymentById(id: string): Promise<Payment | undefined>;
  getPaymentsByTenant(tenantId: string, limit: number, offset: number): Promise<Payment[]>;
  getPaymentCountByTenant(tenantId: string): Promise<number>;
  updatePaymentStatus(id: string, status: string): Promise<Payment | undefined>;
  updatePaymentStripeId(id: string, stripeId: string): Promise<Payment | undefined>;

  // Commissions
  createCommission(commission: InsertCommission): Promise<Commission>;
  getCommissionsByTenant(tenantId: string): Promise<Commission[]>;
  getUnpaidCommissions(): Promise<Commission[]>;
  markCommissionPaid(id: string): Promise<Commission | undefined>;

  // Driver Assignments
  createDriverAssignment(assignment: InsertDriverAssignment): Promise<DriverAssignment>;
  getAssignmentsByOrder(orderId: string): Promise<DriverAssignment[]>;
  getPendingAssignmentsByDriver(driverId: string): Promise<DriverAssignment[]>;
  respondToAssignment(id: string, status: string): Promise<DriverAssignment | undefined>;

  // Analytics
  createDailyMetric(metric: InsertDailyMetric): Promise<DailyMetric>;
  getMetricsByTenant(tenantId: string, startDate: Date, endDate: Date): Promise<DailyMetric[]>;

  // Ratings & Feedback
  createRating(rating: InsertRating): Promise<Rating>;
  getRatingsByTenant(tenantId: string): Promise<Rating[]>;
  getRatingByOrder(orderId: string): Promise<Rating | undefined>;
  getDriverRatings(driverId: string): Promise<Rating[]>;

  // Promotions & Coupons
  createPromotion(promotion: InsertPromotion): Promise<Promotion>;
  getPromotionByCode(code: string, tenantId: string): Promise<Promotion | undefined>;
  getPromotionsByTenant(tenantId: string): Promise<Promotion[]>;
  validatePromoCode(code: string, tenantId: string, orderValue: number): Promise<{ valid: boolean; discount: number; promotion?: Promotion }>;
  incrementPromotionUses(promotionId: string): Promise<void>;

  // Auto-Assignment
  getBestDriverForOrder(orderId: string, latitude: number, longitude: number): Promise<DriverProfile | undefined>;
  autoAssignDriver(orderId: string, tenantId: string): Promise<Order | undefined>;

  // Integrations
  getTenantIntegrations(tenantId: string): Promise<TenantIntegration[]>;
  createTenantIntegration(data: InsertTenantIntegration): Promise<TenantIntegration>;
  updateTenantIntegration(id: string, data: Partial<InsertTenantIntegration>): Promise<TenantIntegration | undefined>;

  // Kitchen Staff
  createKitchenStaff(staff: InsertKitchenStaff): Promise<KitchenStaff>;
  getKitchenStaffByEmail(email: string, tenantId: string): Promise<KitchenStaff | undefined>;
  getKitchenStaffByEmailOnly(email: string): Promise<KitchenStaff | undefined>;
  getKitchenStaffByTenant(tenantId: string): Promise<KitchenStaff[]>;
  updateKitchenStaff(id: string, data: Partial<InsertKitchenStaff>): Promise<KitchenStaff | undefined>;
  deleteKitchenStaff(id: string): Promise<void>;

  // Coupons (optional methods for extended functionality)
  getCoupons?(): Promise<any[]>;
  createCoupon?(coupon: any): Promise<any>;
  updateCoupon?(id: string, data: any): Promise<any>;

  // Ratings (optional method)
  getRatings?(): Promise<any[]>;
}

export class DatabaseStorage implements IStorage {
  // Tenants
  async createTenant(insertTenant: InsertTenant): Promise<Tenant> {
    const tenantValues: typeof tenants.$inferInsert = insertTenant;
    const [tenant] = await db.insert(tenants).values(tenantValues).returning();
    return tenant;
  }

  async getTenant(id: string): Promise<Tenant | undefined> {
    const [tenant] = await db.select().from(tenants).where(eq(tenants.id, id));
    return tenant;
  }

  async getTenantBySlug(slug: string): Promise<Tenant | undefined> {
    const [tenant] = await db.select().from(tenants).where(eq(tenants.slug, slug));
    return tenant;
  }

  async getAllTenants(): Promise<Tenant[]> {
    return db.select().from(tenants).where(eq(tenants.isActive, true));
  }

  async updateTenant(id: string, data: Partial<InsertTenant>): Promise<Tenant | undefined> {
    const updateData: Record<string, any> = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.slug !== undefined) updateData.slug = data.slug;
    if (data.commissionPercentage !== undefined) updateData.commissionPercentage = data.commissionPercentage;
    if (data.logo !== undefined) updateData.logo = data.logo;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.address !== undefined) updateData.address = data.address;
    if (data.carouselImages !== undefined) updateData.carouselImages = data.carouselImages;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    if (data.stripePublicKey !== undefined) updateData.stripePublicKey = data.stripePublicKey;
    if (data.stripeSecretKey !== undefined) updateData.stripeSecretKey = data.stripeSecretKey;
    if (data.whatsappPhone !== undefined) updateData.whatsappPhone = data.whatsappPhone;
    if (data.whatsappWebhookUrl !== undefined) updateData.whatsappWebhookUrl = data.whatsappWebhookUrl;
    if (data.n8nWebhookUrl !== undefined) updateData.n8nWebhookUrl = data.n8nWebhookUrl;
    if (data.useOwnDriver !== undefined) updateData.useOwnDriver = data.useOwnDriver;
    if (data.deliveryFeeBusiness !== undefined) updateData.deliveryFeeBusiness = data.deliveryFeeBusiness;
    if (data.deliveryFeeCustomer !== undefined) updateData.deliveryFeeCustomer = data.deliveryFeeCustomer;
    if (data.operatingHours !== undefined) updateData.operatingHours = data.operatingHours;
    
    const result = await db.update(tenants).set(updateData).where(eq(tenants.id, id)).returning();
    return result[0];
  }

  // Users
  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUsersByRole(role: string): Promise<User[]> {
    return db.select().from(users).where(eq(users.role, role as any));
  }

  async getUsersByTenant(tenantId: string): Promise<User[]> {
    return db.select().from(users).where(eq(users.tenantId, tenantId));
  }

  // Customer Profiles
  async createCustomerProfile(insertProfile: InsertCustomerProfile): Promise<CustomerProfile> {
    const [profile] = await db.insert(customerProfiles).values(insertProfile).returning();
    return profile;
  }

  async getCustomerProfile(userId: string): Promise<CustomerProfile | undefined> {
    const [profile] = await db.select().from(customerProfiles).where(eq(customerProfiles.userId, userId));
    return profile;
  }

  async updateCustomerProfile(userId: string, data: Partial<InsertCustomerProfile>): Promise<CustomerProfile | undefined> {
    const [profile] = await db.update(customerProfiles).set(data).where(eq(customerProfiles.userId, userId)).returning();
    return profile;
  }

  // Driver Profiles
  async createDriverProfile(insertProfile: InsertDriverProfile): Promise<DriverProfile> {
    const [profile] = await db.insert(driverProfiles).values(insertProfile).returning();
    return profile;
  }

  async getDriverProfile(userId: string): Promise<DriverProfile | undefined> {
    const [profile] = await db.select().from(driverProfiles).where(eq(driverProfiles.userId, userId));
    return profile;
  }

  async getAvailableDrivers(): Promise<DriverProfile[]> {
    return db.select().from(driverProfiles).where(eq(driverProfiles.status, "available"));
  }

  async updateDriverStatus(userId: string, status: string): Promise<DriverProfile | undefined> {
    const [profile] = await db.update(driverProfiles).set({ status: status as any }).where(eq(driverProfiles.userId, userId)).returning();
    return profile;
  }

  // Categories
  async createCategory(insertCategory: InsertCategory): Promise<Category> {
    try {
      const [category] = await db.insert(categories).values(insertCategory).returning();
      return category;
    } catch (error) {
      console.error("[DB] Database offline, using MemStorage fallback for createCategory");
      // Fallback: Use MemStorage when DB is down
      return memStorage.createCategory(insertCategory) as any;
    }
  }

  async getCategoriesByTenant(tenantId: string): Promise<Category[]> {
    try {
      return await db.select().from(categories).where(eq(categories.tenantId, tenantId)).orderBy(categories.displayOrder);
    } catch (error) {
      console.error("[DB] Database offline, using MemStorage fallback for getCategoriesByTenant");
      // Fallback: Use MemStorage when DB is down
      return memStorage.getCategoriesByTenant(tenantId) as any;
    }
  }

  async deleteCategory(id: string): Promise<void> {
    await db.delete(categories).where(eq(categories.id, id));
  }

  // Products
  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    try {
      const [product] = await db.insert(products).values(insertProduct).returning();
      return product;
    } catch (error) {
      console.error("[DB] Database offline, using MemStorage fallback for createProduct");
      // Fallback: Use MemStorage when DB is down
      return memStorage.createProduct(insertProduct) as any;
    }
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async getProductsByTenant(tenantId: string): Promise<Product[]> {
    try {
      return await db.select().from(products).where(eq(products.tenantId, tenantId));
    } catch (error) {
      console.error("[DB] Database offline, using MemStorage fallback for getProductsByTenant");
      // Fallback: Use MemStorage when DB is down
      return memStorage.getProductsByTenant(tenantId) as any;
    }
  }

  async getProductsByCategory(categoryId: string): Promise<Product[]> {
    return db.select().from(products).where(and(eq(products.categoryId, categoryId), eq(products.isAvailable, true)));
  }

  async updateProduct(id: string, data: Partial<InsertProduct>): Promise<Product | undefined> {
    try {
      const [product] = await db.update(products).set(data).where(eq(products.id, id)).returning();
      return product;
    } catch (error) {
      console.error("[DB] Database offline, using MemStorage fallback for updateProduct");
      // Fallback: Use MemStorage when DB is down
      return memStorage.updateProduct(id, data) as any;
    }
  }

  async deleteProduct(id: string): Promise<void> {
    try {
      await db.delete(products).where(eq(products.id, id));
    } catch (error) {
      console.error("[DB] Database offline, using MemStorage fallback for deleteProduct");
      // Fallback: Use MemStorage when DB is down
      await memStorage.deleteProduct(id);
    }
  }

  // Orders
  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const [order] = await db.insert(orders).values(insertOrder).returning();
    return order;
  }

  async getOrder(id: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order;
  }

  async getOrdersByTenant(tenantId: string): Promise<Order[]> {
    return db.select().from(orders).where(eq(orders.tenantId, tenantId)).orderBy(desc(orders.createdAt));
  }

  async getOrdersByCustomer(customerId: string): Promise<Order[]> {
    return db.select().from(orders).where(eq(orders.customerId, customerId)).orderBy(desc(orders.createdAt));
  }

  async getOrdersByCustomerPhone(phone: string, tenantId: string): Promise<Order[]> {
    return db.select().from(orders)
      .where(and(eq(orders.customerPhone, phone), eq(orders.tenantId, tenantId)))
      .orderBy(desc(orders.createdAt));
  }

  async getOrdersByDriver(driverId: string): Promise<Order[]> {
    return db.select().from(orders).where(eq(orders.driverId, driverId)).orderBy(desc(orders.createdAt));
  }

  async getPendingOrdersByTenant(tenantId: string): Promise<Order[]> {
    return db.select().from(orders)
      .where(and(eq(orders.tenantId, tenantId), eq(orders.status, "pending")))
      .orderBy(desc(orders.createdAt));
  }

  async updateOrderStatus(id: string, status: string): Promise<Order | undefined> {
    const [order] = await db.update(orders).set({ status: status as any, updatedAt: new Date() }).where(eq(orders.id, id)).returning();
    return order;
  }

  async assignDriver(orderId: string, driverId: string): Promise<Order | undefined> {
    const [order] = await db.update(orders)
      .set({ driverId, status: "out_for_delivery", updatedAt: new Date() })
      .where(and(eq(orders.id, orderId), eq(orders.status, "ready"), isNull(orders.driverId)))
      .returning();
    return order;
  }

  async updateOrderAddress(
    id: string,
    customerId: string,
    data: Partial<Pick<InsertOrder, "deliveryAddress" | "addressLatitude" | "addressLongitude" | "addressReference">>
  ): Promise<Order | undefined> {
    const [order] = await db.update(orders)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(orders.id, id), eq(orders.customerId, customerId), eq(orders.status, "pending")))
      .returning();
    return order;
  }

  async completeDriverDelivery(orderId: string, driverId: string, tenantId: string): Promise<Order | undefined> {
    const [order] = await db.update(orders)
      .set({ status: "delivered", updatedAt: new Date() })
      .where(and(
        eq(orders.id, orderId),
        eq(orders.driverId, driverId),
        eq(orders.tenantId, tenantId),
        eq(orders.status, "out_for_delivery")
      ))
      .returning();
    return order;
  }

  // Create order with transaction (ACID atomicity)
  async createOrderWithTransaction(
    orderData: InsertOrder,
    paymentData?: Omit<InsertPayment, 'orderId'>,
    itemsData?: Omit<InsertOrderItem, 'orderId'>[],
    commissionData?: Omit<InsertCommission, 'orderId'>
  ): Promise<{ order: Order; payment?: Payment; items?: OrderItem[]; commission?: Commission }> {
    return await db.transaction(async (tx: any) => {
      // Validate all products exist BEFORE creating order (FK constraint check)
      if (itemsData && itemsData.length > 0) {
        const productIds = itemsData.map(item => item.productId);
        const existingProducts = await tx.select({ id: products.id }).from(products).where(and(
          inArray(products.id, productIds),
          eq(products.tenantId, orderData.tenantId),
          eq(products.isAvailable, true)
        ));
        const existingIds = existingProducts.map((p: any) => p.id);
        const missingIds = productIds.filter((id: string) => !existingIds.includes(id));
        if (missingIds.length > 0) {
          throw new Error(`Products not found: ${missingIds.join(', ')}. Cannot create order with items referencing deleted products.`);
        }
      }

      // Create order
      const [order] = await tx.insert(orders).values(orderData).returning();

      // Create payment if provided
      let payment: Payment | undefined;
      if (paymentData) {
        const [createdPayment] = await tx.insert(payments).values({
          ...paymentData,
          orderId: order.id,
        } as InsertPayment).returning();
        payment = createdPayment;
      }

      // Create order items if provided
      let items: OrderItem[] = [];
      if (itemsData && itemsData.length > 0) {
        items = await tx.insert(orderItems).values(
          itemsData.map(item => ({
            ...item,
            orderId: order.id,
          }))
        ).returning();
      }

      // Create commission if provided
      let commission: Commission | undefined;
      if (commissionData) {
        const [createdCommission] = await tx.insert(commissions).values({
          ...commissionData,
          orderId: order.id,
        } as InsertCommission).returning();
        commission = createdCommission;
      }

      return { order, payment, items, commission };
    });
  }

  // Order Items
  async createOrderItem(insertItem: InsertOrderItem): Promise<OrderItem> {
    const [item] = await db.insert(orderItems).values(insertItem).returning();
    return item;
  }

  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    return db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  }

  // Payments
  async createPayment(insertPayment: InsertPayment): Promise<Payment> {
    const [payment] = await db.insert(payments).values(insertPayment).returning();
    return payment;
  }

  async getPaymentByOrder(orderId: string): Promise<Payment | undefined> {
    const [payment] = await db.select().from(payments).where(eq(payments.orderId, orderId));
    return payment;
  }

  async getPaymentById(id: string): Promise<Payment | undefined> {
    const [payment] = await db.select().from(payments).where(eq(payments.id, id));
    return payment;
  }

  async getPaymentsByTenant(tenantId: string, limit: number, offset: number): Promise<Payment[]> {
    return db.select().from(payments).where(eq(payments.tenantId, tenantId)).orderBy(desc(payments.createdAt)).limit(limit).offset(offset);
  }

  async getPaymentCountByTenant(tenantId: string): Promise<number> {
    const [result] = await db.select({ count: sql`count(*)`.mapWith(Number) }).from(payments).where(eq(payments.tenantId, tenantId));
    return result?.count || 0;
  }

  async updatePaymentStatus(id: string, status: string): Promise<Payment | undefined> {
    const [payment] = await db.update(payments).set({ status: status as any }).where(eq(payments.id, id)).returning();
    return payment;
  }

  async updatePaymentStripeId(id: string, stripeId: string): Promise<Payment | undefined> {
    const [payment] = await db.update(payments).set({ stripePaymentIntentId: stripeId }).where(eq(payments.id, id)).returning();
    return payment;
  }

  // Atomic transaction: update payment status and order status together
  async updatePaymentAndOrderStatus(paymentId: string, paymentStatus: string, orderId: string, orderStatus: string): Promise<{ payment: Payment; order: Order } | undefined> {
    try {
      // Update both in sequence (Drizzle doesn't support true transactions yet in neon-serverless)
      const [payment] = await db.update(payments).set({ status: paymentStatus as any }).where(eq(payments.id, paymentId)).returning();
      const [order] = await db.update(orders).set({ status: orderStatus as any, updatedAt: new Date() }).where(eq(orders.id, orderId)).returning();
      
      if (payment && order) {
        return { payment, order };
      }
    } catch (error) {
      console.error(`[DB] Error in updatePaymentAndOrderStatus: ${error}`);
    }
    return undefined;
  }

  // Commissions
  async createCommission(insertCommission: InsertCommission): Promise<Commission> {
    const [commission] = await db.insert(commissions).values(insertCommission).returning();
    return commission;
  }

  async getCommissionsByTenant(tenantId: string): Promise<Commission[]> {
    return db.select().from(commissions).where(eq(commissions.tenantId, tenantId)).orderBy(desc(commissions.createdAt));
  }

  async getUnpaidCommissions(): Promise<Commission[]> {
    return db.select().from(commissions).where(eq(commissions.isPaid, false));
  }

  async markCommissionPaid(id: string): Promise<Commission | undefined> {
    const [commission] = await db.update(commissions).set({ isPaid: true }).where(eq(commissions.id, id)).returning();
    return commission;
  }

  // Driver Assignments
  async createDriverAssignment(insertAssignment: InsertDriverAssignment): Promise<DriverAssignment> {
    const [assignment] = await db.insert(driverAssignments).values(insertAssignment).returning();
    return assignment;
  }

  async getAssignmentsByOrder(orderId: string): Promise<DriverAssignment[]> {
    return db.select().from(driverAssignments).where(eq(driverAssignments.orderId, orderId));
  }

  async getPendingAssignmentsByDriver(driverId: string): Promise<DriverAssignment[]> {
    return db.select().from(driverAssignments)
      .where(and(eq(driverAssignments.driverId, driverId), eq(driverAssignments.status, "pending")));
  }

  async respondToAssignment(id: string, status: string): Promise<DriverAssignment | undefined> {
    const [assignment] = await db.update(driverAssignments)
      .set({ status, respondedAt: new Date() })
      .where(eq(driverAssignments.id, id))
      .returning();
    return assignment;
  }

  // Analytics
  async createDailyMetric(insertMetric: InsertDailyMetric): Promise<DailyMetric> {
    const [metric] = await db.insert(dailyMetrics).values(insertMetric).returning();
    return metric;
  }

  async getMetricsByTenant(tenantId: string, startDate: Date, endDate: Date): Promise<DailyMetric[]> {
    return db.select().from(dailyMetrics)
      .where(
        and(
          eq(dailyMetrics.tenantId, tenantId),
          gte(dailyMetrics.date, startDate),
          lte(dailyMetrics.date, endDate)
        )
      )
      .orderBy(dailyMetrics.date);
  }

  // Pending Restaurants
  async getPendingRestaurants(): Promise<any[]> {
    return db.select().from((await import("@shared/schema")).pendingRestaurants).where(eq((await import("@shared/schema")).pendingRestaurants.status, "pending"));
  }

  async getPendingRestaurant(id: string): Promise<any> {
    const [restaurant] = await db.select().from((await import("@shared/schema")).pendingRestaurants).where(eq((await import("@shared/schema")).pendingRestaurants.id, id));
    return restaurant;
  }

  async approvePendingRestaurant(id: string): Promise<void> {
    await db.update((await import("@shared/schema")).pendingRestaurants).set({ status: "approved" }).where(eq((await import("@shared/schema")).pendingRestaurants.id, id));
  }

  async rejectPendingRestaurant(id: string): Promise<void> {
    await db.update((await import("@shared/schema")).pendingRestaurants).set({ status: "rejected" }).where(eq((await import("@shared/schema")).pendingRestaurants.id, id));
  }

  // Pending Drivers
  async getPendingDrivers(): Promise<any[]> {
    return db.select().from((await import("@shared/schema")).pendingDrivers).where(eq((await import("@shared/schema")).pendingDrivers.status, "pending"));
  }

  async getPendingDriver(id: string): Promise<any> {
    const [driver] = await db.select().from((await import("@shared/schema")).pendingDrivers).where(eq((await import("@shared/schema")).pendingDrivers.id, id));
    return driver;
  }

  async approvePendingDriver(id: string): Promise<void> {
    await db.update((await import("@shared/schema")).pendingDrivers).set({ status: "approved" }).where(eq((await import("@shared/schema")).pendingDrivers.id, id));
  }

  async rejectPendingDriver(id: string): Promise<void> {
    await db.update((await import("@shared/schema")).pendingDrivers).set({ status: "rejected" }).where(eq((await import("@shared/schema")).pendingDrivers.id, id));
  }

  // Customer Addresses
  async getCustomerAddresses(userId: string): Promise<any[]> {
    const { customerAddresses } = await import("@shared/schema");
    return db.select().from(customerAddresses).where(eq(customerAddresses.userId, userId));
  }

  async createCustomerAddress(data: any): Promise<any> {
    const { customerAddresses } = await import("@shared/schema");
    const [address] = await db.insert(customerAddresses).values(data).returning();
    return address;
  }

  // Pizza Flavors
  async createPizzaFlavor(flavor: any): Promise<any> {
    const { pizzaFlavors } = await import("@shared/schema");
    const [created] = await db.insert(pizzaFlavors).values(flavor as any).returning();
    return created;
  }

  async getPizzaFlavorsByTenant(tenantId: string): Promise<any[]> {
    const { pizzaFlavors } = await import("@shared/schema");
    return db.select().from(pizzaFlavors)
      .where(and(eq(pizzaFlavors.tenantId, tenantId), eq(pizzaFlavors.isAvailable, true)));
  }

  async getProductFlavors(productId: string): Promise<any[]> {
    const { productFlavors, pizzaFlavors } = await import("@shared/schema");
    return db.select({
      id: pizzaFlavors.id,
      name: pizzaFlavors.name,
      basePrice: pizzaFlavors.basePrice,
      description: pizzaFlavors.description,
    }).from(productFlavors)
      .innerJoin(pizzaFlavors, eq(productFlavors.flavorId, pizzaFlavors.id))
      .where(eq(productFlavors.productId, productId));
  }

  async linkProductFlavor(productId: string, flavorId: string): Promise<any> {
    const { productFlavors } = await import("@shared/schema");
    return db.insert(productFlavors)
      .values({ productId, flavorId })
      .onConflictDoNothing()
      .returning();
  }

  // GPS Tracking
  async updateDriverLocation(userId: string, latitude: number, longitude: number): Promise<void> {
    await db.update(driverProfiles).set({
      currentLatitude: String(latitude),
      currentLongitude: String(longitude),
    }).where(eq(driverProfiles.userId, userId));
  }

  async getActiveDriversLocations(tenantId: string): Promise<any[]> {
    const driverUsers = await db.select().from(users)
      .where(and(eq(users.tenantId, tenantId), eq(users.role, "driver")));
    
    const locations: any[] = [];
    for (const user of driverUsers) {
      const profile = await this.getDriverProfile(user.id);
      if (profile) {
        locations.push({
          driverId: user.id,
          name: user.name,
          lat: profile.currentLatitude,
          lng: profile.currentLongitude,
          onlineStatus: profile.status === "available",
        });
      }
    }
    return locations;
  }

  async getAvailableOrdersByTenant(tenantId: string, status: string): Promise<Order[]> {
    return db.select().from(orders)
      .where(and(eq(orders.tenantId, tenantId), eq(orders.status, status as any), isNull(orders.driverId)));
  }

  // Ratings & Feedback
  async createRating(rating: InsertRating): Promise<Rating> {
    const [created] = await db.insert(ratings).values(rating as any).returning();
    return created;
  }

  async getRatingsByTenant(tenantId: string): Promise<Rating[]> {
    return db.select().from(ratings).where(eq(ratings.tenantId, tenantId));
  }

  async getRatingByOrder(orderId: string): Promise<Rating | undefined> {
    const [rating] = await db.select().from(ratings).where(eq(ratings.orderId, orderId));
    return rating;
  }

  async getDriverRatings(driverId: string): Promise<Rating[]> {
    return db.select().from(ratings).where(eq(ratings.driverId, driverId));
  }

  // Promotions & Coupons
  async createPromotion(promotion: InsertPromotion): Promise<Promotion> {
    const [created] = await db.insert(promotions).values(promotion as any).returning();
    return created;
  }

  async getPromotionByCode(code: string, tenantId: string): Promise<Promotion | undefined> {
    const [promo] = await db.select().from(promotions)
      .where(and(eq(promotions.code, code), eq(promotions.tenantId, tenantId)));
    return promo;
  }

  async getPromotionsByTenant(tenantId: string): Promise<Promotion[]> {
    return db.select().from(promotions)
      .where(and(eq(promotions.tenantId, tenantId), eq(promotions.isActive, true)));
  }

  async validatePromoCode(code: string, tenantId: string, orderValue: number): Promise<{ valid: boolean; discount: number; promotion?: Promotion }> {
    const promo = await this.getPromotionByCode(code, tenantId);
    
    if (!promo) return { valid: false, discount: 0 };
    if (!promo.isActive) return { valid: false, discount: 0 };
    if (promo.maxUses && promo.currentUses >= promo.maxUses) return { valid: false, discount: 0 };
    if (promo.minOrderValue && orderValue < Number(promo.minOrderValue)) return { valid: false, discount: 0 };
    if (promo.endDate && new Date() > promo.endDate) return { valid: false, discount: 0 };
    
    const discount = promo.discountType === 'percentage'
      ? (orderValue * Number(promo.discountValue)) / 100
      : Number(promo.discountValue);
    
    return { valid: true, discount, promotion: promo };
  }

  async incrementPromotionUses(promotionId: string): Promise<void> {
    const promo = await db.select().from(promotions).where(eq(promotions.id, promotionId));
    if (promo[0]) {
      await db.update(promotions)
        .set({ currentUses: (promo[0].currentUses || 0) + 1 })
        .where(eq(promotions.id, promotionId));
    }
  }

  // Auto-Assignment: Find best driver based on GPS distance + rating
  async getBestDriverForOrder(orderId: string, latitude: number, longitude: number): Promise<DriverProfile | undefined> {
    const order = await db.select().from(orders).where(eq(orders.id, orderId));
    if (!order[0]) return undefined;
    
    const availableDrivers = await db.select()
      .from(driverProfiles)
      .innerJoin(users, eq(driverProfiles.userId, users.id))
      .where(and(eq(driverProfiles.status, 'available'), eq(users.tenantId, order[0].tenantId)));
    
    if (availableDrivers.length === 0) return undefined;
    
    // Simple scoring: drivers closer + higher rated get priority
    let bestDriver = availableDrivers[0].driver_profiles;
    let bestScore = -Infinity;
    
    for (const item of availableDrivers) {
      const driver = item.driver_profiles;
      const lat = Number(driver.currentLatitude || 0);
      const lng = Number(driver.currentLongitude || 0);
      const distance = Math.sqrt(Math.pow(lat - latitude, 2) + Math.pow(lng - longitude, 2));
      const score = (Number(driver.rating) || 4.0) - (distance * 0.1);
      
      if (score > bestScore) {
        bestScore = score;
        bestDriver = driver;
      }
    }
    
    return bestDriver;
  }

  async autoAssignDriver(orderId: string, tenantId: string): Promise<Order | undefined> {
    const order = await db.select().from(orders).where(and(
      eq(orders.id, orderId),
      eq(orders.tenantId, tenantId),
      eq(orders.status, "ready"),
      isNull(orders.driverId)
    ));
    if (!order[0]) return undefined;
    
    const latitude = Number(order[0].addressLatitude || 0);
    const longitude = Number(order[0].addressLongitude || 0);
    const driver = await this.getBestDriverForOrder(orderId, latitude, longitude);
    
    if (!driver || !driver.userId) return undefined;
    
    return this.assignDriver(orderId, driver.userId);
  }

  // Integrations
  async getTenantIntegrations(tenantId: string): Promise<TenantIntegration[]> {
    return db.select().from(tenantIntegrations).where(eq(tenantIntegrations.tenantId, tenantId));
  }

  async createTenantIntegration(data: InsertTenantIntegration): Promise<TenantIntegration> {
    const [result] = await db.insert(tenantIntegrations).values(data).returning();
    return result;
  }

  async updateTenantIntegration(id: string, data: Partial<InsertTenantIntegration>): Promise<TenantIntegration | undefined> {
    const [result] = await db.update(tenantIntegrations).set({ ...data, updatedAt: new Date() }).where(eq(tenantIntegrations.id, id)).returning();
    return result;
  }

  // Equipe da cozinha
  async createKitchenStaff(staff: InsertKitchenStaff): Promise<KitchenStaff> {
    const [result] = await db.insert(kitchenStaff).values(staff).returning();
    return result;
  }

  async getKitchenStaffByEmail(email: string, tenantId: string): Promise<KitchenStaff | undefined> {
    const [result] = await db.select().from(kitchenStaff)
      .where(and(eq(kitchenStaff.email, email), eq(kitchenStaff.tenantId, tenantId)));
    return result;
  }

  async getKitchenStaffByEmailOnly(email: string): Promise<KitchenStaff | undefined> {
    const [result] = await db.select().from(kitchenStaff).where(eq(kitchenStaff.email, email));
    return result;
  }

  async getKitchenStaffByTenant(tenantId: string): Promise<KitchenStaff[]> {
    return db.select().from(kitchenStaff).where(eq(kitchenStaff.tenantId, tenantId));
  }

  async updateKitchenStaff(id: string, data: Partial<InsertKitchenStaff>): Promise<KitchenStaff | undefined> {
    const [result] = await db.update(kitchenStaff).set(data).where(eq(kitchenStaff.id, id)).returning();
    return result;
  }

  async deleteKitchenStaff(id: string): Promise<void> {
    await db.delete(kitchenStaff).where(eq(kitchenStaff.id, id));
  }
}

// SmartStorage: Fallback from Database to MemStorage on connection errors
export class SmartStorage implements IStorage {
  private dbStorage = new DatabaseStorage();
  private memStorage: any = memStorage;
  private useMemStorage = false;

  private async tryDb<T>(fn: () => Promise<T>, fallbackFn: () => Promise<T>): Promise<T> {
    // A memória é permitida somente no modo de desenvolvimento.
    if (this.useMemStorage) {
      if (process.env.NODE_ENV === "production") {
        throw new Error("Banco de dados indisponível; armazenamento em memória está desativado em produção.");
      }
      return fallbackFn();
    }
    
    try {
      return await fn();
    } catch (err: any) {
      // Detect database connection errors
      const isDbError = 
        err?.errno === -3007 || 
        err?.errno === -3008 ||
        err?.code === 'ENOTFOUND' || 
        err?.code === 'ECONNREFUSED' ||
        err?.code === 'ENETUNREACH' ||
        err?.code === 'EADDRNOTAVAIL' ||
        err?.message?.includes('ENOTFOUND') ||
        err?.message?.includes('ECONNREFUSED') ||
        err?.message?.includes('ENETUNREACH') ||
        err?.message?.includes('connect') ||
        err?.message?.includes('getaddrinfo');
      
      if (isDbError) {
        if (process.env.NODE_ENV === "production") {
          throw new Error("Banco de dados indisponível; operação interrompida para evitar perda de dados.");
        }
        console.warn("[SmartStorage] 🔄 Database unavailable, using MemStorage fallback");
        this.useMemStorage = true;
        try {
          return await fallbackFn();
        } catch (fallbackErr) {
          console.error("[SmartStorage] ❌ Fallback also failed:", fallbackErr);
          throw fallbackErr;
        }
      }
      throw err;
    }
  }

  // Tenants
  async createTenant(tenant: InsertTenant): Promise<Tenant> {
    return this.tryDb(
      () => this.dbStorage.createTenant(tenant),
      () => this.memStorage.createTenant(tenant)
    );
  }

  async getTenant(id: string): Promise<Tenant | undefined> {
    return this.tryDb(
      () => this.dbStorage.getTenant(id),
      () => this.memStorage.getTenant(id)
    );
  }

  async getTenantBySlug(slug: string): Promise<Tenant | undefined> {
    return this.tryDb(
      () => this.dbStorage.getTenantBySlug(slug),
      () => this.memStorage.getTenantBySlug(slug)
    );
  }

  async getAllTenants(): Promise<Tenant[]> {
    return this.tryDb(
      () => this.dbStorage.getAllTenants(),
      () => this.memStorage.getAllTenants()
    );
  }

  async updateTenant(id: string, data: Partial<InsertTenant>): Promise<Tenant | undefined> {
    return this.tryDb(
      () => this.dbStorage.updateTenant(id, data),
      () => this.memStorage.updateTenant(id, data)
    );
  }

  // Users
  async createUser(user: InsertUser): Promise<User> {
    return this.tryDb(
      () => this.dbStorage.createUser(user),
      () => this.memStorage.createUser(user)
    );
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.tryDb(
      () => this.dbStorage.getUser(id),
      () => this.memStorage.getUser(id)
    );
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return this.tryDb(
      () => this.dbStorage.getUserByEmail(email),
      () => this.memStorage.getUserByEmail(email)
    );
  }

  async getUsersByRole(role: string): Promise<User[]> {
    return this.tryDb(
      () => this.dbStorage.getUsersByRole(role),
      () => this.memStorage.getUsersByRole(role)
    );
  }

  async getUsersByTenant(tenantId: string): Promise<User[]> {
    return this.tryDb(
      () => this.dbStorage.getUsersByTenant(tenantId),
      () => this.memStorage.getUsersByTenant(tenantId)
    );
  }

  // Customer Profiles
  async createCustomerProfile(profile: InsertCustomerProfile): Promise<CustomerProfile> {
    return this.tryDb(
      () => this.dbStorage.createCustomerProfile(profile),
      () => this.memStorage.createCustomerProfile(profile)
    );
  }

  async getCustomerProfile(userId: string): Promise<CustomerProfile | undefined> {
    return this.tryDb(
      () => this.dbStorage.getCustomerProfile(userId),
      () => this.memStorage.getCustomerProfile(userId)
    );
  }

  async updateCustomerProfile(userId: string, data: Partial<InsertCustomerProfile>): Promise<CustomerProfile | undefined> {
    return this.tryDb(
      () => this.dbStorage.updateCustomerProfile(userId, data),
      () => this.memStorage.updateCustomerProfile(userId, data)
    );
  }

  // Driver Profiles
  async createDriverProfile(profile: InsertDriverProfile): Promise<DriverProfile> {
    return this.tryDb(
      () => this.dbStorage.createDriverProfile(profile),
      () => this.memStorage.createDriverProfile(profile)
    );
  }

  async getDriverProfile(userId: string): Promise<DriverProfile | undefined> {
    return this.tryDb(
      () => this.dbStorage.getDriverProfile(userId),
      () => this.memStorage.getDriverProfile(userId)
    );
  }

  async getAvailableDrivers(): Promise<DriverProfile[]> {
    return this.tryDb(
      () => this.dbStorage.getAvailableDrivers(),
      () => this.memStorage.getAvailableDrivers()
    );
  }

  async updateDriverStatus(userId: string, status: string): Promise<DriverProfile | undefined> {
    return this.tryDb(
      () => this.dbStorage.updateDriverStatus(userId, status),
      () => this.memStorage.updateDriverStatus(userId, status)
    );
  }

  // Categories
  async createCategory(category: InsertCategory): Promise<Category> {
    return this.tryDb(
      () => this.dbStorage.createCategory(category),
      () => this.memStorage.createCategory(category)
    );
  }

  async getCategoriesByTenant(tenantId: string): Promise<Category[]> {
    return this.tryDb(
      () => this.dbStorage.getCategoriesByTenant(tenantId),
      () => this.memStorage.getCategoriesByTenant(tenantId)
    );
  }

  async deleteCategory(id: string): Promise<void> {
    return this.tryDb(
      () => this.dbStorage.deleteCategory(id),
      () => this.memStorage.deleteCategory(id)
    );
  }

  // Products
  async createProduct(product: InsertProduct): Promise<Product> {
    return this.tryDb(
      () => this.dbStorage.createProduct(product),
      () => this.memStorage.createProduct(product)
    );
  }

  async getProduct(id: string): Promise<Product | undefined> {
    return this.tryDb(
      () => this.dbStorage.getProduct(id),
      () => this.memStorage.getProduct(id)
    );
  }

  async getProductsByTenant(tenantId: string): Promise<Product[]> {
    return this.tryDb(
      () => this.dbStorage.getProductsByTenant(tenantId),
      () => this.memStorage.getProductsByTenant(tenantId)
    );
  }

  async getProductsByCategory(categoryId: string): Promise<Product[]> {
    return this.tryDb(
      () => this.dbStorage.getProductsByCategory(categoryId),
      () => this.memStorage.getProductsByCategory(categoryId)
    );
  }

  async updateProduct(id: string, data: Partial<InsertProduct>): Promise<Product | undefined> {
    return this.tryDb(
      () => this.dbStorage.updateProduct(id, data),
      () => this.memStorage.updateProduct(id, data)
    );
  }

  async deleteProduct(id: string): Promise<void> {
    return this.tryDb(
      () => this.dbStorage.deleteProduct(id),
      () => this.memStorage.deleteProduct(id)
    );
  }

  // Orders
  async createOrder(order: InsertOrder): Promise<Order> {
    return this.tryDb(
      () => this.dbStorage.createOrder(order),
      () => this.memStorage.createOrder(order)
    );
  }

  async getOrder(id: string): Promise<Order | undefined> {
    return this.tryDb(
      () => this.dbStorage.getOrder(id),
      () => this.memStorage.getOrder(id)
    );
  }

  async getOrdersByTenant(tenantId: string): Promise<Order[]> {
    return this.tryDb(
      () => this.dbStorage.getOrdersByTenant(tenantId),
      () => this.memStorage.getOrdersByTenant(tenantId)
    );
  }

  async getOrdersByCustomer(customerId: string): Promise<Order[]> {
    return this.tryDb(
      () => this.dbStorage.getOrdersByCustomer(customerId),
      () => this.memStorage.getOrdersByCustomer(customerId)
    );
  }

  async getOrdersByDriver(driverId: string): Promise<Order[]> {
    return this.tryDb(
      () => this.dbStorage.getOrdersByDriver(driverId),
      () => this.memStorage.getOrdersByDriver(driverId)
    );
  }

  async getOrdersByCustomerPhone(phone: string, tenantId: string): Promise<Order[]> {
    return this.tryDb(
      () => this.dbStorage.getOrdersByCustomerPhone(phone, tenantId),
      () => this.memStorage.getOrdersByCustomerPhone(phone, tenantId)
    );
  }

  async getPendingOrdersByTenant(tenantId: string): Promise<Order[]> {
    return this.tryDb(
      () => this.dbStorage.getPendingOrdersByTenant(tenantId),
      () => this.memStorage.getPendingOrdersByTenant(tenantId)
    );
  }

  async updateOrderStatus(id: string, status: string): Promise<Order | undefined> {
    return this.tryDb(
      () => this.dbStorage.updateOrderStatus(id, status),
      () => this.memStorage.updateOrderStatus(id, status)
    );
  }

  async updateOrderAddress(
    id: string,
    customerId: string,
    data: Partial<Pick<InsertOrder, "deliveryAddress" | "addressLatitude" | "addressLongitude" | "addressReference">>
  ): Promise<Order | undefined> {
    return this.tryDb(
      () => this.dbStorage.updateOrderAddress(id, customerId, data),
      () => this.memStorage.updateOrderAddress(id, customerId, data)
    );
  }

  async completeDriverDelivery(orderId: string, driverId: string, tenantId: string): Promise<Order | undefined> {
    return this.tryDb(
      () => this.dbStorage.completeDriverDelivery(orderId, driverId, tenantId),
      () => this.memStorage.completeDriverDelivery(orderId, driverId, tenantId)
    );
  }

  async assignDriver(orderId: string, driverId: string): Promise<Order | undefined> {
    return this.tryDb(
      () => this.dbStorage.assignDriver(orderId, driverId),
      () => this.memStorage.assignDriver(orderId, driverId)
    );
  }

  async createOrderWithTransaction(orderData: InsertOrder, paymentData?: InsertPayment, itemsData?: InsertOrderItem[], commissionData?: InsertCommission): Promise<{ order: Order; payment?: Payment; items?: OrderItem[]; commission?: Commission }> {
    return this.tryDb(
      () => this.dbStorage.createOrderWithTransaction(orderData, paymentData, itemsData, commissionData),
      () => this.memStorage.createOrderWithTransaction(orderData, paymentData, itemsData, commissionData)
    );
  }

  // Order Items
  async createOrderItem(item: InsertOrderItem): Promise<OrderItem> {
    return this.tryDb(
      () => this.dbStorage.createOrderItem(item),
      () => this.memStorage.createOrderItem(item)
    );
  }

  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    return this.tryDb(
      () => this.dbStorage.getOrderItems(orderId),
      () => this.memStorage.getOrderItems(orderId)
    );
  }

  // Payments
  async createPayment(payment: InsertPayment): Promise<Payment> {
    return this.tryDb(
      () => this.dbStorage.createPayment(payment),
      () => this.memStorage.createPayment(payment)
    );
  }

  async getPaymentByOrder(orderId: string): Promise<Payment | undefined> {
    return this.tryDb(
      () => this.dbStorage.getPaymentByOrder(orderId),
      () => this.memStorage.getPaymentByOrder(orderId)
    );
  }

  async getPaymentById(id: string): Promise<Payment | undefined> {
    return this.tryDb(
      () => this.dbStorage.getPaymentById(id),
      () => this.memStorage.getPaymentById(id)
    );
  }

  async getPaymentsByTenant(tenantId: string, limit: number, offset: number): Promise<Payment[]> {
    return this.tryDb(
      () => this.dbStorage.getPaymentsByTenant(tenantId, limit, offset),
      () => this.memStorage.getPaymentsByTenant(tenantId, limit, offset)
    );
  }

  async getPaymentCountByTenant(tenantId: string): Promise<number> {
    return this.tryDb(
      () => this.dbStorage.getPaymentCountByTenant(tenantId),
      () => this.memStorage.getPaymentCountByTenant(tenantId)
    );
  }

  async updatePaymentStatus(id: string, status: string): Promise<Payment | undefined> {
    return this.tryDb(
      () => this.dbStorage.updatePaymentStatus(id, status),
      () => this.memStorage.updatePaymentStatus(id, status)
    );
  }

  async updatePaymentStripeId(id: string, stripeId: string): Promise<Payment | undefined> {
    return this.tryDb(
      () => this.dbStorage.updatePaymentStripeId(id, stripeId),
      () => this.memStorage.updatePaymentStripeId(id, stripeId)
    );
  }

  // Commissions
  async createCommission(commission: InsertCommission): Promise<Commission> {
    return this.tryDb(
      () => this.dbStorage.createCommission(commission),
      () => this.memStorage.createCommission(commission)
    );
  }

  async getCommissionsByTenant(tenantId: string): Promise<Commission[]> {
    return this.tryDb(
      () => this.dbStorage.getCommissionsByTenant(tenantId),
      () => this.memStorage.getCommissionsByTenant(tenantId)
    );
  }

  async getUnpaidCommissions(): Promise<Commission[]> {
    return this.tryDb(
      () => this.dbStorage.getUnpaidCommissions(),
      () => this.memStorage.getUnpaidCommissions()
    );
  }

  async markCommissionPaid(id: string): Promise<Commission | undefined> {
    return this.tryDb(
      () => this.dbStorage.markCommissionPaid(id),
      () => this.memStorage.markCommissionPaid(id)
    );
  }

  // Driver Assignments
  async createDriverAssignment(assignment: InsertDriverAssignment): Promise<DriverAssignment> {
    return this.tryDb(
      () => this.dbStorage.createDriverAssignment(assignment),
      () => this.memStorage.createDriverAssignment(assignment)
    );
  }

  async getAssignmentsByOrder(orderId: string): Promise<DriverAssignment[]> {
    return this.tryDb(
      () => this.dbStorage.getAssignmentsByOrder(orderId),
      () => this.memStorage.getAssignmentsByOrder(orderId)
    );
  }

  async getPendingAssignmentsByDriver(driverId: string): Promise<DriverAssignment[]> {
    return this.tryDb(
      () => this.dbStorage.getPendingAssignmentsByDriver(driverId),
      () => this.memStorage.getPendingAssignmentsByDriver(driverId)
    );
  }

  async respondToAssignment(id: string, status: string): Promise<DriverAssignment | undefined> {
    return this.tryDb(
      () => this.dbStorage.respondToAssignment(id, status),
      () => this.memStorage.respondToAssignment(id, status)
    );
  }

  // Analytics
  async createDailyMetric(metric: InsertDailyMetric): Promise<DailyMetric> {
    return this.tryDb(
      () => this.dbStorage.createDailyMetric(metric),
      () => this.memStorage.createDailyMetric(metric)
    );
  }

  async getMetricsByTenant(tenantId: string, startDate: Date, endDate: Date): Promise<DailyMetric[]> {
    return this.tryDb(
      () => this.dbStorage.getMetricsByTenant(tenantId, startDate, endDate),
      () => this.memStorage.getMetricsByTenant(tenantId, startDate, endDate)
    );
  }

  async getPendingRestaurants() {
    return this.tryDb(
      () => this.dbStorage.getPendingRestaurants(),
      () => this.memStorage.getPendingRestaurants()
    );
  }

  async getCustomerAddresses(userId: string) {
    return this.tryDb(
      () => this.dbStorage.getCustomerAddresses(userId),
      () => this.memStorage.getCustomerAddresses(userId)
    );
  }

  async createCustomerAddress(data: any) {
    return this.tryDb(
      () => this.dbStorage.createCustomerAddress(data),
      () => this.memStorage.createCustomerAddress(data)
    );
  }

  // GPS Tracking
  async updateDriverLocation(userId: string, latitude: number, longitude: number): Promise<void> {
    return this.tryDb(
      () => this.dbStorage.updateDriverLocation(userId, latitude, longitude),
      () => Promise.resolve()
    );
  }

  async getActiveDriversLocations(tenantId: string): Promise<any[]> {
    return this.tryDb(
      () => this.dbStorage.getActiveDriversLocations(tenantId),
      () => Promise.resolve([])
    );
  }

  async getAvailableOrdersByTenant(tenantId: string, status: string): Promise<Order[]> {
    return this.tryDb(
      () => this.dbStorage.getAvailableOrdersByTenant(tenantId, status),
      () => this.memStorage.getOrdersByTenant(tenantId)
    );
  }

  // Ratings & Feedback
  async createRating(rating: InsertRating): Promise<Rating> {
    return this.tryDb(() => this.dbStorage.createRating(rating), () => Promise.reject('DB unavailable'));
  }

  async getRatingsByTenant(tenantId: string): Promise<Rating[]> {
    return this.tryDb(() => this.dbStorage.getRatingsByTenant(tenantId), () => Promise.resolve([]));
  }

  async getRatingByOrder(orderId: string): Promise<Rating | undefined> {
    return this.tryDb(() => this.dbStorage.getRatingByOrder(orderId), () => Promise.resolve(undefined));
  }

  async getDriverRatings(driverId: string): Promise<Rating[]> {
    return this.tryDb(() => this.dbStorage.getDriverRatings(driverId), () => Promise.resolve([]));
  }

  // Promotions & Coupons
  async createPromotion(promotion: InsertPromotion): Promise<Promotion> {
    return this.tryDb(() => this.dbStorage.createPromotion(promotion), () => Promise.reject('DB unavailable'));
  }

  async getPromotionByCode(code: string, tenantId: string): Promise<Promotion | undefined> {
    return this.tryDb(() => this.dbStorage.getPromotionByCode(code, tenantId), () => Promise.resolve(undefined));
  }

  async getPromotionsByTenant(tenantId: string): Promise<Promotion[]> {
    return this.tryDb(() => this.dbStorage.getPromotionsByTenant(tenantId), () => Promise.resolve([]));
  }

  async validatePromoCode(code: string, tenantId: string, orderValue: number): Promise<{ valid: boolean; discount: number; promotion?: Promotion }> {
    return this.tryDb(() => this.dbStorage.validatePromoCode(code, tenantId, orderValue), () => Promise.resolve({ valid: false, discount: 0 }));
  }

  async incrementPromotionUses(promotionId: string): Promise<void> {
    return this.tryDb(() => this.dbStorage.incrementPromotionUses(promotionId), () => Promise.resolve());
  }

  // Auto-Assignment
  async getBestDriverForOrder(orderId: string, latitude: number, longitude: number): Promise<DriverProfile | undefined> {
    return this.tryDb(() => this.dbStorage.getBestDriverForOrder(orderId, latitude, longitude), () => Promise.resolve(undefined));
  }

  async autoAssignDriver(orderId: string, tenantId: string): Promise<Order | undefined> {
    return this.tryDb(() => this.dbStorage.autoAssignDriver(orderId, tenantId), () => Promise.resolve(undefined));
  }

  // Integrations
  async getTenantIntegrations(tenantId: string): Promise<TenantIntegration[]> {
    return this.tryDb(
      () => db.select().from(tenantIntegrations).where(eq(tenantIntegrations.tenantId, tenantId)),
      () => Promise.resolve([])
    );
  }

  async createTenantIntegration(data: InsertTenantIntegration): Promise<TenantIntegration> {
    return this.tryDb(
      async () => {
        const [result] = await db.insert(tenantIntegrations).values(data).returning();
        return result;
      },
      async () => ({ ...data, id: '', createdAt: new Date(), updatedAt: new Date() } as TenantIntegration)
    );
  }

  async updateTenantIntegration(id: string, data: Partial<InsertTenantIntegration>): Promise<TenantIntegration | undefined> {
    return this.tryDb(
      async () => {
        const [result] = await db.update(tenantIntegrations).set({ ...data, updatedAt: new Date() }).where(eq(tenantIntegrations.id, id)).returning();
        return result;
      },
      () => Promise.resolve(undefined)
    );
  }

  // Kitchen Staff
  async createKitchenStaff(staff: InsertKitchenStaff): Promise<KitchenStaff> {
    return this.tryDb(
      async () => {
        const [result] = await db.insert(kitchenStaff).values(staff).returning();
        return result;
      },
      async () => ({ ...staff, id: nanoid() } as KitchenStaff)
    );
  }

  async getKitchenStaffByEmail(email: string, tenantId: string): Promise<KitchenStaff | undefined> {
    return this.tryDb(
      async () => {
        const [result] = await db.select().from(kitchenStaff).where(and(eq(kitchenStaff.email, email), eq(kitchenStaff.tenantId, tenantId)));
        return result;
      },
      () => Promise.resolve(undefined)
    );
  }

  async getKitchenStaffByEmailOnly(email: string): Promise<KitchenStaff | undefined> {
    return this.tryDb(
      async () => {
        const [result] = await db.select().from(kitchenStaff).where(eq(kitchenStaff.email, email));
        return result;
      },
      () => Promise.resolve(undefined)
    );
  }

  async getKitchenStaffByTenant(tenantId: string): Promise<KitchenStaff[]> {
    return this.tryDb(
      async () => db.select().from(kitchenStaff).where(eq(kitchenStaff.tenantId, tenantId)),
      () => Promise.resolve([])
    );
  }

  async updateKitchenStaff(id: string, data: Partial<InsertKitchenStaff>): Promise<KitchenStaff | undefined> {
    return this.tryDb(
      async () => {
        const [result] = await db.update(kitchenStaff).set(data).where(eq(kitchenStaff.id, id)).returning();
        return result;
      },
      () => Promise.resolve(undefined)
    );
  }

  async deleteKitchenStaff(id: string): Promise<void> {
    return this.tryDb(
      async () => {
        await db.delete(kitchenStaff).where(eq(kitchenStaff.id, id));
      },
      () => Promise.resolve()
    );
  }
}

export const storage = new SmartStorage();

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export async function paginate<T>(
  query: any,
  countQuery: any,
  page: number = 1,
  limit: number = 50
): Promise<PaginatedResult<T>> {
  const offset = (page - 1) * limit;
  const [{ count }] = await countQuery;
  const data = await query.offset(offset).limit(limit);
  
  return {
    data,
    total: count || 0,
    page,
    limit,
    pages: Math.ceil((count || 0) / limit),
  };
}
