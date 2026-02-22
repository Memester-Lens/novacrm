import { Router, Request, Response } from 'express';
import { eq, like, or, sql, desc, asc, and, count } from 'drizzle-orm';
import { opportunityCreateSchema, opportunityUpdateSchema, listQuerySchema } from '@novacrm/shared';
import { db } from '../db/connection.js';
import { accounts, contacts, opportunities, activities } from '../db/schema.js';
import { authMiddleware } from '../middleware/auth.js';
import { validate, validateQuery } from '../middleware/validate.js';
import { successResponse, errorResponse } from '../utils/response.js';

const router = Router();

// GET /api/opportunities — List with search, sort, order, page, limit; optional stage filter
router.get('/', validateQuery(listQuerySchema), (req: Request, res: Response) => {
  try {
    const { search, sort, order, page, limit } = req.query as unknown as {
      search?: string;
      sort?: string;
      order: 'asc' | 'desc';
      page: number;
      limit: number;
    };
    const stage = req.query.stage as string | undefined;

    // Build where conditions
    const conditions = [];
    if (search) {
      const searchPattern = `%${search}%`;
      conditions.push(like(opportunities.name, searchPattern));
    }
    if (stage) {
      conditions.push(eq(opportunities.stage, stage));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Get total count
    const totalResult = db
      .select({ total: count() })
      .from(opportunities)
      .where(whereClause)
      .get();
    const total = totalResult?.total ?? 0;

    // Determine sort column
    const sortColumnMap: Record<string, any> = {
      name: opportunities.name,
      createdAt: opportunities.createdAt,
      amount: opportunities.amount,
      stage: opportunities.stage,
      closeDate: opportunities.closeDate,
    };
    const sortColumn = sortColumnMap[sort ?? ''] ?? opportunities.createdAt;
    const orderFn = order === 'asc' ? asc : desc;

    // Fetch paginated results
    const offset = (page - 1) * limit;
    const results = db
      .select()
      .from(opportunities)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(limit)
      .offset(offset)
      .all();

    res.json(successResponse(results, { total, page, limit }));
  } catch (err) {
    console.error('List opportunities error:', err);
    res.status(500).json(errorResponse('Failed to list opportunities', 'SERVER_ERROR'));
  }
});

// GET /api/opportunities/:id — Detail with related account and contact
router.get('/:id', (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    const opportunity = db
      .select()
      .from(opportunities)
      .where(eq(opportunities.id, id))
      .get();

    if (!opportunity) {
      res.status(404).json(errorResponse('Opportunity not found', 'NOT_FOUND'));
      return;
    }

    // Fetch related account (if any)
    const relatedAccount = opportunity.accountId
      ? db.select().from(accounts).where(eq(accounts.id, opportunity.accountId)).get() ?? null
      : null;

    // Fetch related contact (if any)
    const relatedContact = opportunity.contactId
      ? db.select().from(contacts).where(eq(contacts.id, opportunity.contactId)).get() ?? null
      : null;

    res.json(
      successResponse({
        ...opportunity,
        account: relatedAccount,
        contact: relatedContact,
      })
    );
  } catch (err) {
    console.error('Get opportunity error:', err);
    res.status(500).json(errorResponse('Failed to get opportunity', 'SERVER_ERROR'));
  }
});

// POST /api/opportunities — Create (requires auth)
router.post('/', authMiddleware, validate(opportunityCreateSchema), (req: Request, res: Response) => {
  try {
    const created = db
      .insert(opportunities)
      .values({
        ...req.body,
        ownerId: req.user!.id,
      })
      .returning()
      .get();

    // Create activity for opportunity creation
    db.insert(activities)
      .values({
        type: 'note',
        subject: 'Opportunity created',
        entityType: 'opportunity',
        entityId: created.id,
        userId: req.user!.id,
      })
      .run();

    res.status(201).json(successResponse(created));
  } catch (err) {
    console.error('Create opportunity error:', err);
    res.status(500).json(errorResponse('Failed to create opportunity', 'SERVER_ERROR'));
  }
});

// PATCH /api/opportunities/:id — Update (requires auth); track stage changes
router.patch('/:id', authMiddleware, validate(opportunityUpdateSchema), (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    const existing = db
      .select()
      .from(opportunities)
      .where(eq(opportunities.id, id))
      .get();

    if (!existing) {
      res.status(404).json(errorResponse('Opportunity not found', 'NOT_FOUND'));
      return;
    }

    const oldStage = existing.stage;

    const updated = db
      .update(opportunities)
      .set({
        ...req.body,
        updatedAt: sql`(datetime('now'))`,
      })
      .where(eq(opportunities.id, id))
      .returning()
      .get();

    // Track stage change as an activity
    if (req.body.stage && req.body.stage !== oldStage) {
      const newStage = req.body.stage;
      db.insert(activities)
        .values({
          type: 'stage_change',
          subject: `Stage changed from ${oldStage} to ${newStage}`,
          entityType: 'opportunity',
          entityId: id,
          userId: req.user!.id,
          metadata: JSON.stringify({ oldStage, newStage }),
        })
        .run();
    }

    res.json(successResponse(updated));
  } catch (err) {
    console.error('Update opportunity error:', err);
    res.status(500).json(errorResponse('Failed to update opportunity', 'SERVER_ERROR'));
  }
});

// DELETE /api/opportunities/:id — Delete (requires auth)
router.delete('/:id', authMiddleware, (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    const existing = db
      .select()
      .from(opportunities)
      .where(eq(opportunities.id, id))
      .get();

    if (!existing) {
      res.status(404).json(errorResponse('Opportunity not found', 'NOT_FOUND'));
      return;
    }

    db.delete(opportunities).where(eq(opportunities.id, id)).run();

    res.json(successResponse({ success: true }));
  } catch (err) {
    console.error('Delete opportunity error:', err);
    res.status(500).json(errorResponse('Failed to delete opportunity', 'SERVER_ERROR'));
  }
});

export { router as opportunitiesRouter };
