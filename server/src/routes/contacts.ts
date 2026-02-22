import { Router, Request, Response } from 'express';
import { eq, like, or, sql, desc, asc, and, count } from 'drizzle-orm';
import { contactCreateSchema, contactUpdateSchema, listQuerySchema } from '@novacrm/shared';
import { db } from '../db/connection.js';
import { accounts, contacts, opportunities, activities } from '../db/schema.js';
import { authMiddleware } from '../middleware/auth.js';
import { validate, validateQuery } from '../middleware/validate.js';
import { successResponse, errorResponse } from '../utils/response.js';

const router = Router();

// GET /api/contacts — List with search, sort, order, page, limit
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
          like(contacts.firstName, searchPattern),
          like(contacts.lastName, searchPattern),
          like(contacts.email, searchPattern),
          like(contacts.title, searchPattern)
        )
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Get total count
    const totalResult = db
      .select({ total: count() })
      .from(contacts)
      .where(whereClause)
      .get();
    const total = totalResult?.total ?? 0;

    // Determine sort column
    const sortColumnMap: Record<string, any> = {
      firstName: contacts.firstName,
      lastName: contacts.lastName,
      email: contacts.email,
      createdAt: contacts.createdAt,
    };
    const sortColumn = sortColumnMap[sort ?? ''] ?? contacts.createdAt;
    const orderFn = order === 'asc' ? asc : desc;

    // Fetch paginated results
    const offset = (page - 1) * limit;
    const results = db
      .select()
      .from(contacts)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(limit)
      .offset(offset)
      .all();

    res.json(successResponse(results, { total, page, limit }));
  } catch (err) {
    console.error('List contacts error:', err);
    res.status(500).json(errorResponse('Failed to list contacts', 'SERVER_ERROR'));
  }
});

// GET /api/contacts/:id — Detail with related account and opportunities
router.get('/:id', (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    const contact = db.select().from(contacts).where(eq(contacts.id, id)).get();

    if (!contact) {
      res.status(404).json(errorResponse('Contact not found', 'NOT_FOUND'));
      return;
    }

    // Fetch related account (if any)
    const relatedAccount = contact.accountId
      ? db.select().from(accounts).where(eq(accounts.id, contact.accountId)).get() ?? null
      : null;

    // Fetch related opportunities
    const relatedOpportunities = db
      .select()
      .from(opportunities)
      .where(eq(opportunities.contactId, id))
      .all();

    res.json(
      successResponse({
        ...contact,
        account: relatedAccount,
        opportunities: relatedOpportunities,
      })
    );
  } catch (err) {
    console.error('Get contact error:', err);
    res.status(500).json(errorResponse('Failed to get contact', 'SERVER_ERROR'));
  }
});

// POST /api/contacts — Create (requires auth)
router.post('/', authMiddleware, validate(contactCreateSchema), (req: Request, res: Response) => {
  try {
    const created = db
      .insert(contacts)
      .values({
        ...req.body,
        ownerId: req.user!.id,
      })
      .returning()
      .get();

    // Create activity for contact creation
    db.insert(activities)
      .values({
        type: 'note',
        subject: 'Contact created',
        entityType: 'contact',
        entityId: created.id,
        userId: req.user!.id,
      })
      .run();

    res.status(201).json(successResponse(created));
  } catch (err) {
    console.error('Create contact error:', err);
    res.status(500).json(errorResponse('Failed to create contact', 'SERVER_ERROR'));
  }
});

// PATCH /api/contacts/:id — Update (requires auth)
router.patch('/:id', authMiddleware, validate(contactUpdateSchema), (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    const existing = db.select().from(contacts).where(eq(contacts.id, id)).get();
    if (!existing) {
      res.status(404).json(errorResponse('Contact not found', 'NOT_FOUND'));
      return;
    }

    const updated = db
      .update(contacts)
      .set({
        ...req.body,
        updatedAt: sql`(datetime('now'))`,
      })
      .where(eq(contacts.id, id))
      .returning()
      .get();

    res.json(successResponse(updated));
  } catch (err) {
    console.error('Update contact error:', err);
    res.status(500).json(errorResponse('Failed to update contact', 'SERVER_ERROR'));
  }
});

// DELETE /api/contacts/:id — Delete (requires auth)
router.delete('/:id', authMiddleware, (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    const existing = db.select().from(contacts).where(eq(contacts.id, id)).get();
    if (!existing) {
      res.status(404).json(errorResponse('Contact not found', 'NOT_FOUND'));
      return;
    }

    db.delete(contacts).where(eq(contacts.id, id)).run();

    res.json(successResponse({ success: true }));
  } catch (err) {
    console.error('Delete contact error:', err);
    res.status(500).json(errorResponse('Failed to delete contact', 'SERVER_ERROR'));
  }
});

export { router as contactsRouter };
