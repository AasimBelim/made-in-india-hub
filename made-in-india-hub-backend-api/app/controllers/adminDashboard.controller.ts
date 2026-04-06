import { Request, Response } from 'express';
import db from '../../db/db';
import { users, stores, products, categories, productInquiries, mediaLibrary } from '../../db/schema';
import { sql, eq } from 'drizzle-orm';

export const getAdminDashboardSummary = async (req: Request, res: Response) => {
  try {
    // Total counts
    const [userCountRow] = await db.select({ count: sql<number>`COUNT(*)` }).from(users);
    const [storeCountRow] = await db.select({ count: sql<number>`COUNT(*)` }).from(stores);
    const [productCountRow] = await db.select({ count: sql<number>`COUNT(*)` }).from(products);
    const [categoryCountRow] = await db.select({ count: sql<number>`COUNT(*)` }).from(categories);
    const [inquiryCountRow] = await db.select({ count: sql<number>`COUNT(*)` }).from(productInquiries);
    const [mediaCountRow] = await db.select({ count: sql<number>`COUNT(*)` }).from(mediaLibrary);

    // Optionally, get more detailed stats (active/inactive, product status)
    const [activeUserCountRow] = await db.select({ count: sql<number>`COUNT(*)` }).from(users).where(eq(users.status, true));
    const [inactiveUserCountRow] = await db.select({ count: sql<number>`COUNT(*)` }).from(users).where(eq(users.status, false));

    const productStatusCounts = await db
      .select({ status: products.productStatus, count: sql<number>`COUNT(*)` })
      .from(products)
      .groupBy(products.productStatus);

    return res.json({
      status: true,
      message: 'Admin dashboard summary',
      data: {
        totalUsers: Number(userCountRow.count),
        activeUsers: Number(activeUserCountRow.count),
        inactiveUsers: Number(inactiveUserCountRow.count),
        totalStores: Number(storeCountRow.count),
        totalProducts: Number(productCountRow.count),
        totalCategories: Number(categoryCountRow.count),
        totalProductInquiries: Number(inquiryCountRow.count),
        totalMediaFiles: Number(mediaCountRow.count),
        productStatusCounts: productStatusCounts.map(row => ({ status: row.status, count: Number(row.count) })),
      },
    });
  } catch (error) {
    console.error('Error fetching admin dashboard summary:', error);
    return res.status(500).json({
      status: false,
      message: error instanceof Error ? error.message : 'Internal server error',
    });
  }
};
