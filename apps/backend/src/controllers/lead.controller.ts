import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
const EmailVerificationStatus = {
  UNVERIFIED: 'UNVERIFIED',
  VERIFIED: 'VERIFIED',
  CATCH_ALL: 'CATCH_ALL',
  INVALID: 'INVALID',
} as const;
type EmailVerificationStatus = typeof EmailVerificationStatus[keyof typeof EmailVerificationStatus];
import { prisma, isDbConnected } from '../config/db';
import { redisConnection } from '../config/redis';
import { ApiResponse } from '../utils/apiResponse';
import { AppError } from '../utils/appError';
import { leadQueue } from '../queues/leadQueue';
import { scraperService } from '../services/scraper.service';
import { loadLeadsFromDisk, saveLeadsToDisk } from '../utils/localStore';
import { createLeadSchema, updateLeadSchema, bulkLeadSchema } from '../validations/crm';
import { isStrictAdmin } from '../middleware/auth.middleware';
import type { EnrichedLead } from '../types/lead.types';
import type { Lead } from '@prisma/client';

// In-Memory Lead Store backed by disk persistence (server/data/leads.json)
export const inMemoryLeadStore: any[] = loadLeadsFromDisk();

type LeadInput = z.infer<typeof updateLeadSchema>;

/** Drop empty-string/undefined optionals so Prisma receives clean partial data. */
function cleanLeadData(data: LeadInput): Partial<Lead> & Record<string, unknown> {
  const cleaned: Record<string, unknown> = { ...(data as Record<string, unknown>) };
  for (const key of Object.keys(cleaned)) {
    if (cleaned[key] === '' || cleaned[key] === undefined) delete cleaned[key];
  }
  return cleaned;
}

/**
 * CRM ownership scope: a signed-in non-admin user only ever sees their own
 * leads. Anonymous (SSR/scripts) and strict-admin callers keep legacy access.
 */
function scopedUserId(req: Request): string | null {
  return req.user && !isStrictAdmin(req.user) ? req.user.id : null;
}

function assertLeadAccess(req: Request, lead: { userId?: string | null }): void {
  const scope = scopedUserId(req);
  if (scope && lead.userId && lead.userId !== scope) {
    throw AppError.notFound('Lead not found');
  }
}

/** Map a discovered lead to Prisma create data (CRM fields included; unverified by default). */
export function buildLeadCreateData(l: EnrichedLead, userId: string) {
  return {
    userId,
    name: l.name,
    jobTitle: l.jobTitle ?? undefined,
    company: l.company,
    email: l.email ?? undefined,
    linkedinUrl: l.linkedinUrl ?? undefined,
    domain: l.domain ?? undefined,
    sourcePlatform: l.sourcePlatform || 'LinkedIn',
    verificationStatus: l.verificationStatus || 'UNVERIFIED',
    phone: typeof l.phone === 'string' ? l.phone : undefined,
    location: typeof l.location === 'string' ? l.location : undefined,
    industry: typeof l.industry === 'string' ? l.industry : undefined,
    companySize: typeof l.companySize === 'string' ? l.companySize : undefined,
    intentSignal: typeof l.intentSignal === 'string' ? l.intentSignal : undefined,
    confidence: typeof l.confidence === 'number' ? l.confidence : undefined,
    pipelineStage: 'discovered',
  };
}

/**
 * Persist scanned leads deduplicated by (userId, linkedinUrl) — the schema's
 * unique constraint makes rescans idempotent instead of duplicating rows.
 * Returns DB rows (with real ids) in the same order as the input.
 */
export async function persistScannedLeadsToDb(userId: string, enriched: EnrichedLead[]): Promise<Lead[]> {
  if (enriched.length === 0) return [];

  const urls = Array.from(
    new Set(enriched.map((l) => l.linkedinUrl?.trim()).filter((u): u is string => Boolean(u))),
  );
  const withUrlData = enriched
    .filter((l) => Boolean(l.linkedinUrl?.trim()))
    .map((l) => buildLeadCreateData(l, userId));
  const withoutUrl = enriched.filter((l) => !l.linkedinUrl?.trim());

  try {
    if (withUrlData.length > 0) {
      await prisma.lead.createMany({ data: withUrlData, skipDuplicates: true });
    }
    const [urlRows, noUrlRows] = await Promise.all([
      urls.length > 0
        ? prisma.lead.findMany({ where: { userId, linkedinUrl: { in: urls } } })
        : Promise.resolve([] as Lead[]),
      withoutUrl.length > 0
        ? Promise.all(withoutUrl.map((l) => prisma.lead.create({ data: buildLeadCreateData(l, userId) })))
        : Promise.resolve([] as Lead[]),
    ]);

    const byUrl = new Map(urlRows.map((row) => [row.linkedinUrl?.trim(), row]));
    let noUrlIdx = 0;
    const ordered: Lead[] = [];
    for (const lead of enriched) {
      const url = lead.linkedinUrl?.trim();
      if (url) {
        const match = byUrl.get(url);
        if (match) ordered.push(match);
      } else if (noUrlRows[noUrlIdx]) {
        ordered.push(noUrlRows[noUrlIdx]);
        noUrlIdx += 1;
      }
    }
    return ordered;
  } catch {
    // Fallback to per-row upsert if batch insert encounters an unexpected edge case.
    const rows: Lead[] = [];
    const CHUNK = 5;
    for (let i = 0; i < enriched.length; i += CHUNK) {
      const slice = enriched.slice(i, i + CHUNK);
      const persisted = await Promise.all(
        slice.map(async (l) => {
          const data = buildLeadCreateData(l, userId);
          const url = data.linkedinUrl?.trim();
          if (url) {
            try {
              return await prisma.lead.upsert({
                where: { userId_linkedinUrl: { userId, linkedinUrl: url } },
                update: {},
                create: data,
              });
            } catch {
              // Fall through to plain create.
            }
          }
          return prisma.lead.create({ data });
        }),
      );
      rows.push(...persisted);
    }
    return rows;
  }
}

export class LeadController {
  static async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, userEmail, q, company, verificationStatus, page = '1', limit = '100' } = req.query;

      const pageNumber = Math.max(1, parseInt(String(page), 10) || 1);
      const pageSize = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 100));
      const skip = (pageNumber - 1) * pageSize;
      const scopeId = scopedUserId(req);

      // ── Circuit Breaker: When DB is unreachable, immediately serve from local store (0ms delay) ──
      if (!isDbConnected) {
        let filtered = scopeId
          ? inMemoryLeadStore.filter((l) => l.userId === scopeId)
          : [...inMemoryLeadStore];
        if (q) {
          const queryStr = String(q).toLowerCase();
          filtered = filtered.filter(
            (l) =>
              (l.name && l.name.toLowerCase().includes(queryStr)) ||
              (l.company && l.company.toLowerCase().includes(queryStr)) ||
              (l.jobTitle && l.jobTitle.toLowerCase().includes(queryStr)) ||
              (l.email && l.email.toLowerCase().includes(queryStr)) ||
              (l.domain && l.domain.toLowerCase().includes(queryStr))
          );
        }
        if (company) {
          const compStr = String(company).toLowerCase();
          filtered = filtered.filter((l) => l.company && l.company.toLowerCase().includes(compStr));
        }
        if (verificationStatus) {
          filtered = filtered.filter((l) => String(l.verificationStatus).toUpperCase() === String(verificationStatus).toUpperCase());
        }

        const paginated = filtered.slice(skip, skip + pageSize);
        ApiResponse.success(res, {
          message: 'Leads retrieved successfully (High-Speed Local Store)',
          data: paginated,
          meta: {
            page: pageNumber,
            limit: pageSize,
            total: filtered.length,
            totalPages: Math.ceil(filtered.length / pageSize),
          },
        });
        return;
      }

      // If DB is connected, query the database with fallback to local store
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const where: any = {};

      const targetEmail = !scopeId && userEmail ? String(userEmail) : (!scopeId && userId && String(userId).includes('@') ? String(userId) : null);
      if (scopeId) {
        where.userId = scopeId;
      } else if (targetEmail) {
        try {
          const u = await prisma.user.findUnique({ where: { email: targetEmail } });
          if (u) {
            where.userId = u.id;
          }
        } catch (lookupErr: any) {
          console.warn('[warn] User lookup by email failed; listing unfiltered leads:', lookupErr?.message);
        }
      } else if (!scopeId && userId && String(userId).startsWith('c') && String(userId).length > 10) {
        where.userId = String(userId);
      }
      const { pipelineStage, saved } = req.query;
      if (pipelineStage) where.pipelineStage = String(pipelineStage);
      if (saved === 'true' || saved === 'false') where.saved = saved === 'true';
      if (company) where.company = { contains: String(company), mode: 'insensitive' };
      if (verificationStatus) where.verificationStatus = String(verificationStatus);

      if (q) {
        const queryStr = String(q);
        where.OR = [
          { name: { contains: queryStr, mode: 'insensitive' } },
          { company: { contains: queryStr, mode: 'insensitive' } },
          { jobTitle: { contains: queryStr, mode: 'insensitive' } },
          { email: { contains: queryStr, mode: 'insensitive' } },
          { domain: { contains: queryStr, mode: 'insensitive' } },
        ];
      }

      try {
        let [total, leads] = await Promise.all([
          prisma.lead.count({ where }),
          prisma.lead.findMany({
            where,
            skip,
            take: pageSize,
            orderBy: { createdAt: 'desc' },
          }),
        ]);
        if (total === 0 && where.userId && !scopeId) {
          delete where.userId;
          [total, leads] = await Promise.all([
            prisma.lead.count({ where }),
            prisma.lead.findMany({
              where,
              skip,
              take: pageSize,
              orderBy: { createdAt: 'desc' },
            }),
          ]);
        }

        if (total > 0) {

          // Merge newly scanned in-memory leads (unscoped callers only —
          // merging the global store would leak other users' leads).
          const combined = scopeId ? leads : [...inMemoryLeadStore.slice(0, 50), ...leads];
          const seen = new Set<string>();
          const unique = combined.filter((l) => {
            const key = (l.linkedinUrl || l.name || '').toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });

          ApiResponse.success(res, {
            message: 'Leads retrieved successfully',
            data: unique.slice(skip, skip + pageSize),
            meta: {
              page: pageNumber,
              limit: pageSize,
              total: unique.length,
              totalPages: Math.ceil(unique.length / pageSize),
            },
          });
          return;
        }
      } catch (dbErr: any) {
        console.warn('[warn] DB query notice, serving from verified in-memory store:', dbErr.message);
      }

      // Fallback to in-memory store (scoped to the caller when signed in)
      let filtered = scopeId
        ? inMemoryLeadStore.filter((l) => l.userId === scopeId)
        : [...inMemoryLeadStore];
      if (q) {
        const queryStr = String(q).toLowerCase();
        filtered = filtered.filter(
          (l) =>
            l.name?.toLowerCase().includes(queryStr) ||
            l.company?.toLowerCase().includes(queryStr) ||
            l.jobTitle?.toLowerCase().includes(queryStr) ||
            l.email?.toLowerCase().includes(queryStr)
        );
      }
      if (company) {
        const compStr = String(company).toLowerCase();
        filtered = filtered.filter((l) => l.company?.toLowerCase().includes(compStr));
      }

      ApiResponse.success(res, {
        message: 'Leads retrieved successfully (Fallback Store)',
        data: filtered.slice(skip, skip + pageSize),
        meta: {
          page: pageNumber,
          limit: pageSize,
          total: filtered.length,
          totalPages: Math.ceil(filtered.length / pageSize),
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      if (!isDbConnected) {
        const lead = inMemoryLeadStore.find((l) => l.id === id);
        if (!lead) throw AppError.notFound(`Lead with ID ${id} not found`);
        assertLeadAccess(req, lead);
        ApiResponse.success(res, { data: lead });
        return;
      }

      const lead = await prisma.lead.findUnique({
        where: { id },
        include: { user: { select: { id: true, email: true, name: true, credits: true } } },
      });

      if (!lead) {
        throw AppError.notFound(`Lead with ID ${id} not found`);
      }
      assertLeadAccess(req, lead);

      ApiResponse.success(res, {
        message: 'Lead retrieved successfully',
        data: lead,
      });
    } catch (err) {
      next(err);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = createLeadSchema.parse(req.body);
      const userId = req.user?.id ?? validated.userId;
      if (!userId) {
        throw AppError.badRequest('userId is required when creating a lead without an authenticated session.');
      }
      const { userId: _bodyUserId, verificationStatus: _ignored, ...rest } = validated;
      // Manual leads start UNVERIFIED — only the verification pipeline may mark VERIFIED.
      const data = { ...cleanLeadData(rest), userId, verificationStatus: 'UNVERIFIED' };

      if (!isDbConnected) {
        const newLead = {
          id: `lead_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          ...data,
          createdAt: new Date().toISOString(),
        };
        inMemoryLeadStore.unshift(newLead);
        saveLeadsToDisk(inMemoryLeadStore);
        ApiResponse.created(res, { message: 'Lead created successfully', data: newLead });
        return;
      }

      const lead = await prisma.lead.create({
        data: data as never,
      });

      ApiResponse.created(res, {
        message: 'Lead created successfully',
        data: lead,
      });
    } catch (err) {
      next(err);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const parsed = updateLeadSchema.parse(req.body);
      const data = cleanLeadData(parsed);
      delete data.userId; // ownership is immutable via PATCH
      if (!isStrictAdmin(req.user)) delete data.verificationStatus;
      if (Object.keys(data).length === 0) {
        throw AppError.badRequest('No updatable fields provided.');
      }

      if (!isDbConnected) {
        const idx = inMemoryLeadStore.findIndex((l) => l.id === id);
        if (idx === -1) throw AppError.notFound(`Lead with ID ${id} not found`);
        assertLeadAccess(req, inMemoryLeadStore[idx]);
        inMemoryLeadStore[idx] = { ...inMemoryLeadStore[idx], ...data };
        saveLeadsToDisk(inMemoryLeadStore);
        ApiResponse.success(res, { message: 'Lead updated successfully', data: inMemoryLeadStore[idx] });
        return;
      }

      const existing = await prisma.lead.findUnique({ where: { id } });
      if (!existing) throw AppError.notFound(`Lead with ID ${id} not found`);
      assertLeadAccess(req, existing);

      const lead = await prisma.lead.update({
        where: { id },
        data: data as never,
      });

      ApiResponse.success(res, {
        message: 'Lead updated successfully',
        data: lead,
      });
    } catch (err) {
      next(err);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const removeFromMemory = () => {
        const idx = inMemoryLeadStore.findIndex((l) => l.id === id);
        if (idx !== -1) {
          inMemoryLeadStore.splice(idx, 1);
          saveLeadsToDisk(inMemoryLeadStore);
        }
      };

      if (!isDbConnected) {
        const idx = inMemoryLeadStore.findIndex((l) => l.id === id);
        if (idx === -1) throw AppError.notFound(`Lead with ID ${id} not found`);
        assertLeadAccess(req, inMemoryLeadStore[idx]);
        removeFromMemory();
        ApiResponse.noContent(res);
        return;
      }

      const existing = await prisma.lead.findUnique({ where: { id } });
      if (!existing) throw AppError.notFound(`Lead with ID ${id} not found`);
      assertLeadAccess(req, existing);
      await prisma.lead.delete({ where: { id } });
      removeFromMemory();
      ApiResponse.noContent(res);
    } catch (err) {
      next(err);
    }
  }

  /** POST /leads/bulk — bulk delete / stage move / save for the CRM toolbar (ownership-scoped). */
  static async bulk(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { ids, action, stage } = bulkLeadSchema.parse(req.body);
      const scopeId = scopedUserId(req);
      const uniqueIds = Array.from(new Set(ids));

      if (!isDbConnected) {
        const affectedIds: string[] = [];
        for (const id of uniqueIds) {
          const lead = inMemoryLeadStore.find((l) => l.id === id);
          if (!lead) continue;
          if (scopeId && lead.userId && lead.userId !== scopeId) continue;
          if (action === 'delete') {
            inMemoryLeadStore.splice(inMemoryLeadStore.indexOf(lead), 1);
          } else if (action === 'stage') {
            lead.pipelineStage = stage;
          } else {
            lead.saved = action === 'save';
          }
          affectedIds.push(id);
        }
        saveLeadsToDisk(inMemoryLeadStore);
        ApiResponse.success(res, {
          message: `Bulk ${action} completed for ${affectedIds.length} lead(s).`,
          data: { action, count: affectedIds.length, ids: affectedIds },
        });
        return;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const where: any = { id: { in: uniqueIds } };
      if (scopeId) where.userId = scopeId;
      const rows = await prisma.lead.findMany({ where, select: { id: true } });
      const affectedIds = rows.map((row) => row.id);

      if (action === 'delete') {
        await prisma.lead.deleteMany({ where });
        for (let i = inMemoryLeadStore.length - 1; i >= 0; i -= 1) {
          if (affectedIds.includes(inMemoryLeadStore[i].id)) inMemoryLeadStore.splice(i, 1);
        }
        saveLeadsToDisk(inMemoryLeadStore);
      } else if (action === 'stage') {
        await prisma.lead.updateMany({ where, data: { pipelineStage: stage } });
      } else {
        await prisma.lead.updateMany({ where, data: { saved: action === 'save' } });
      }

      ApiResponse.success(res, {
        message: `Bulk ${action} completed for ${affectedIds.length} lead(s).`,
        data: { action, count: affectedIds.length, ids: affectedIds },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/leads/stream
   * Server-Sent Events endpoint — pushes real-time scan progress to the browser.
   */
  static streamScanProgress(req: Request, res: Response): void {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders();

    const send = (event: string, data: object) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    const steps = [
      { pct: 15, stage: 'Connecting to Serper.dev Google API...' },
      { pct: 45, stage: 'Discovering live multi-platform profiles & emails...' },
      { pct: 80, stage: 'Scoring intent signals & verifying leads...' },
      { pct: 100, stage: 'Scan complete! Dashboard updated.' },
    ];

    let i = 0;
    const interval = setInterval(() => {
      if (i >= steps.length) {
        send('done', { pct: 100, stage: 'Scan complete!' });
        clearInterval(interval);
        res.end();
        return;
      }
      send('progress', steps[i]);
      i++;
    }, 1500);

    req.on('close', () => clearInterval(interval));
  }

  /**
   * POST /api/leads/scan
   * Executes live multi-platform lead discovery and immediately returns enriched leads.
   */
  static async runTargetedScan(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const scanSchema = z.object({
        userId: z.string().min(1, 'userId is required'),
        query: z.string().optional(),
        platform: z.string().optional(),
        jobTitle: z.string().max(255).optional(),
        location: z.string().max(255).optional(),
        industry: z.string().max(255).optional(),
        keywords: z.array(z.string()).max(20).optional(),
        maxResults: z.number().int().min(1).max(50).optional().default(50),
        apiKey: z.string().optional(),
        excludeUrls: z.array(z.string()).optional(),
      });

      const headerApiKey = (req.headers['x-search-api-key'] || req.headers['x-api-key']) as string | undefined;
      const rawBody = { ...req.body };
      if (!rawBody.apiKey && headerApiKey) {
        rawBody.apiKey = headerApiKey;
      }
      const payload = scanSchema.parse(rawBody);

      // 3. Duplicate Prevention & Fresh Results:
      // Filter out previously fetched URLs for current workspace/session so new searches yield fresh leads
      const existingStoreUrls = inMemoryLeadStore
        .map((l) => (l.linkedinUrl || l.url || '').trim().toLowerCase())
        .filter(Boolean);
      const clientExcludeUrls = Array.isArray(payload.excludeUrls) ? payload.excludeUrls : [];
      const combinedExcludeUrls = Array.from(new Set([...existingStoreUrls, ...clientExcludeUrls.map((u: string) => u.toLowerCase().trim())]));

      console.log(`[start] [LeadController] Executing direct multi-platform discovery for "${payload.query || payload.jobTitle || 'Executive'}" on "${payload.platform || 'linkedin'}" (target: ${payload.maxResults || 50}, excluding ${combinedExcludeUrls.length} existing URLs)...`);
      const enriched = await scraperService.discoverLeads({
        ...payload,
        excludeUrls: combinedExcludeUrls,
      });

      // Prepend newly discovered leads to inMemoryLeadStore and persist to disk
      for (const lead of enriched) {
        const existingIdx = inMemoryLeadStore.findIndex(
          (item) => item.linkedinUrl && lead.linkedinUrl && item.linkedinUrl.toLowerCase() === lead.linkedinUrl.toLowerCase()
        );
        const formatted = {
          id: `lead_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          ...lead,
          createdAt: new Date().toISOString(),
          isNew: existingIdx < 0, // Mark as new only if it's the first time seeing this URL
        };
        if (existingIdx >= 0) {
          inMemoryLeadStore[existingIdx] = { ...inMemoryLeadStore[existingIdx], ...formatted };
        } else {
          inMemoryLeadStore.unshift(formatted);
        }
      }
      // Bound the fallback store so repeated scans can't grow it (and the
      // JSON disk snapshot) without limit.
      if (inMemoryLeadStore.length > 500) inMemoryLeadStore.length = 500;
      saveLeadsToDisk(inMemoryLeadStore);

      // ── Circuit Breaker: ONLY attempt Prisma write if isDbConnected is true ──
      // Response leads carry real DB ids (merged over enrichment extras) so
      // CRM actions (stage/saved/edit/delete) work immediately after a scan.
      let responseLeads: unknown[] = enriched;
      if (isDbConnected) {
        try {
          let targetUserId = payload.userId;
          if (payload.userId.includes('@')) {
            const dbUser = await prisma.user.upsert({
              where: { email: payload.userId },
              update: {},
              create: { email: payload.userId, credits: 500 },
            });
            targetUserId = dbUser.id;
          } else {
            const dbUser = await prisma.user.upsert({
              where: { id: payload.userId },
              update: {},
              create: { id: payload.userId, email: `${payload.userId}@clienthunter.ai`, credits: 100 },
            });
            targetUserId = dbUser.id;
          }

          if (enriched.length > 0) {
            const rows = await persistScannedLeadsToDb(targetUserId, enriched);
            responseLeads = enriched.map((l, idx) => ({ ...l, ...(rows[idx] ?? {}) }));
            console.log(`[ok] [LeadController] Successfully persisted ${rows.length} leads to database (deduplicated by profile URL).`);
          }
        } catch (dbErr: any) {
          console.warn(`[warn] [LeadController] Prisma persist notice (saved to disk store):`, dbErr.message);
        }
      }

      // Optionally queue background job if queue is running.
      // Bound the enqueue: with Redis unreachable, BullMQ's offline queue would
      // otherwise buffer the command indefinitely and hang the scan response.
      const scanJobId = `scan-${payload.userId}-${Date.now()}`;
      try {
        if (leadQueue && redisConnection?.status === 'ready') {
          await Promise.race([
            leadQueue.add('scan-notify', payload, {
              jobId: scanJobId,
              removeOnComplete: true,
            }),
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error('queue enqueue timed out (Redis unreachable)')), 1500),
            ),
          ]);
        }
      } catch (queueErr: any) {
        console.warn('[warn] Scan notification enqueue failed (scan results unaffected):', queueErr?.message);
      }

      ApiResponse.success(res, {
        statusCode: 200,
        message: `Targeted scan completed successfully. Discovered ${responseLeads.length} B2B leads.`,
        data: {
          leads: responseLeads,
          count: responseLeads.length,
          jobId: scanJobId,
        },
      });
    } catch (err) {
      next(err);
    }
  }
}
