import { Router, Request, Response } from 'express';
import { eq, like, or, sql, desc, asc, and, count } from 'drizzle-orm';
import { accountCreateSchema, accountUpdateSchema, listQuerySchema } from '@novacrm/shared';
import { db } from '../db/connection.js';
import { accounts, contacts, opportunities, activities } from '../db/schema.js';
import { authMiddleware } from '../middleware/auth.js';
import { validate, validateQuery } from '../middleware/validate.js';
import { successResponse, errorResponse } from '../utils/response.js';

const router = Router();

// GET /api/accounts — List with search, sort, order, page, limit
router.get('/', validateQuery(listQuerySchema), (req: Request, res: Response) => {
  try {
    const { search, sort, order, page, limit } = req.query as unknown as {
      search?: string;
      sort?: string;
      order: 'asc' | 'desc';
      page: number;
      limit: number;
    };

    // Build where conditions
    const conditions = [];
    if (search) {
      const searchPattern = `%${search}%`;
      conditions.push(
        or(
          like(accounts.name, searchPattern),
          like(accounts.industry, searchPattern),
          like(accounts.website, searchPattern)
        )
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Get total count
    const totalResult = db
      .select({ total: count() })
      .from(accounts)
      .where(whereClause)
      .get();
    const total = totalResult?.total ?? 0;

    // Determine sort column
    const sortColumnMap: Record<string, any> = {
      name: accounts.name,
      createdAt: accounts.createdAt,
      annualRevenue: accounts.annualRevenue,
      industry: accounts.industry,
    };
    const sortColumn = sortColumnMap[sort ?? ''] ?? accounts.createdAt;
    const orderFn = order === 'asc' ? asc : desc;

    // Fetch paginated results
    const offset = (page - 1) * limit;
    const results = db
      .select()
      .from(accounts)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(limit)
      .offset(offset)
      .all();

    res.json(successResponse(results, { total, page, limit }));
  } catch (err) {
    console.error('List accounts error:', err);
    res.status(500).json(errorResponse('Failed to list accounts', 'SERVER_ERROR'));
  }
});

// GET /api/accounts/:id — Detail with related contacts & opportunities
router.get('/:id', (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    const account = db.select().from(accounts).where(eq(accounts.id, id)).get();

    if (!account) {
      res.status(404).json(errorResponse('Account not found', 'NOT_FOUND'));
      return;
    }

    const relatedContacts = db
      .select()
      .from(contacts)
      .where(eq(contacts.accountId, id))
      .all();

    const relatedOpportunities = db
      .select()
      .from(opportunities)
      .where(eq(opportunities.accountId, id))
      .all();

    res.json(
      successResponse({
        ...account,
        contacts: relatedContacts,
        opportunities: relatedOpportunities,
      })
    );
  } catch (err) {
    console.error('Get account error:', err);
    res.status(500).json(errorResponse('Failed to get account', 'SERVER_ERROR'));
  }
});

// POST /api/accounts — Create (requires auth)
router.post('/', authMiddleware, validate(accountCreateSchema), (req: Request, res: Response) => {
  try {
    const created = db
      .insert(accounts)
      .values({
        ...req.body,
        ownerId: req.user!.id,
      })
      .returning()
      .get();

    // Create activity for account creation
    db.insert(activities)
      .values({
        type: 'note',
        subject: 'Account created',
        entityType: 'account',
        entityId: created.id,
        userId: req.user!.id,
      })
      .run();

    res.status(201).json(successResponse(created));
  } catch (err) {
    console.error('Create account error:', err);
    res.status(500).json(errorResponse('Failed to create account', 'SERVER_ERROR'));
  }
});

// PATCH /api/accounts/:id — Update (requires auth)
router.patch('/:id', authMiddleware, validate(accountUpdateSchema), (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    const existing = db.select().from(accounts).where(eq(accounts.id, id)).get();
    if (!existing) {
      res.status(404).json(errorResponse('Account not found', 'NOT_FOUND'));
      return;
    }

    const updated = db
      .update(accounts)
      .set({
        ...req.body,
        updatedAt: sql`(datetime('now'))`,
      })
      .where(eq(accounts.id, id))
      .returning()
      .get();

    res.json(successResponse(updated));
  } catch (err) {
    console.error('Update account error:', err);
    res.status(500).json(errorResponse('Failed to update account', 'SERVER_ERROR'));
  }
});

// DELETE /api/accounts/:id — Delete (requires auth)
router.delete('/:id', authMiddleware, (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    const existing = db.select().from(accounts).where(eq(accounts.id, id)).get();
    if (!existing) {
      res.status(404).json(errorResponse('Account not found', 'NOT_FOUND'));
      return;
    }

    db.delete(accounts).where(eq(accounts.id, id)).run();

    res.json(successResponse({ success: true }));
  } catch (err) {
    console.error('Delete account error:', err);
    res.status(500).json(errorResponse('Failed to delete account', 'SERVER_ERROR'));
  }
});

export { router as accountsRouter };
