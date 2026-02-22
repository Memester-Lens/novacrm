import { Router, Request, Response } from 'express';
import { eq, sql, desc, count, sum } from 'drizzle-orm';
import { db } from '../db/connection.js';
import { accounts, contacts, opportunities, activities, users } from '../db/schema.js';
import { authMiddleware } from '../middleware/auth.js';
import { successResponse, errorResponse } from '../utils/response.js';

const router = Router();

// GET /api/dashboard — Returns dashboard metrics
router.get('/', authMiddleware, (req: Request, res: Response) => {
  try {
    // Total accounts
    const totalAccountsResult = db
      .select({ total: count() })
      .from(accounts)
      .get();
    const totalAccounts = totalAccountsResult?.total ?? 0;

    // Total contacts
    const totalContactsResult = db
      .select({ total: count() })
      .from(contacts)
      .get();
    const totalContacts = totalContactsResult?.total ?? 0;

    // Total opportunities
    const totalOpportunitiesResult = db
      .select({ total: count() })
      .from(opportunities)
      .get();
    const totalOpportunities = totalOpportunitiesResult?.total ?? 0;

    // Total pipeline value: sum of amount where stage NOT IN ('closed_won', 'closed_lost')
    const pipelineResult = db
      .select({ total: sum(opportunities.amount) })
      .from(opportunities)
      .where(
        sql`${opportunities.stage} NOT IN ('closed_won', 'closed_lost')`
      )
      .get();
    const totalPipelineValue = Number(pipelineResult?.total ?? 0);

    // Won deals value: sum of amount where stage = 'closed_won'
    const wonResult = db
      .select({ total: sum(opportunities.amount) })
      .from(opportunities)
      .where(eq(opportunities.stage, 'closed_won'))
      .get();
    const wonDealsValue = Number(wonResult?.total ?? 0);

    // Lost deals count
    const lostResult = db
      .select({ total: count() })
      .from(opportunities)
      .where(eq(opportunities.stage, 'closed_lost'))
      .get();
    const lostDealsCount = lostResult?.total ?? 0;

    // Stage distribution: group by stage, count and sum amount
    const stageDistribution = db
      .select({
        stage: opportunities.stage,
        count: count(),
        value: sum(opportunities.amount),
      })
      .from(opportunities)
      .groupBy(opportunities.stage)
      .all()
      .map((row) => ({
        stage: row.stage,
        count: row.count,
        value: Number(row.value ?? 0),
      }));

    // Recent activities: last 10 activities with user info
    const recentActivities = db
      .select({
        id: activities.id,
        type: activities.type,
        subject: activities.subject,
        body: activities.body,
        entityType: activities.entityType,
        entityId: activities.entityId,
        userId: activities.userId,
        metadata: activities.metadata,
        createdAt: activities.createdAt,
        userFirstName: users.firstName,
        userLastName: users.lastName,
        userEmail: users.email,
      })
      .from(activities)
      .leftJoin(users, eq(activities.userId, users.id))
      .orderBy(desc(activities.createdAt))
      .limit(10)
      .all()
      .map((row) => ({
        id: row.id,
        type: row.type,
        subject: row.subject,
        body: row.body,
        entityType: row.entityType,
        entityId: row.entityId,
        userId: row.userId,
        metadata: row.metadata,
        createdAt: row.createdAt,
        user: row.userFirstName
          ? {
              firstName: row.userFirstName,
              lastName: row.userLastName,
              email: row.userEmail,
            }
          : null,
      }));

    res.json(
      successResponse({
        totalAccounts,
        totalContacts,
        totalOpportunities,
        totalPipelineValue,
        wonDealsValue,
        lostDealsCount,
        stageDistribution,
        recentActivities,
      })
    );
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json(errorResponse('Failed to load dashboard', 'SERVER_ERROR'));
  }
});

export { router as dashboardRouter };
