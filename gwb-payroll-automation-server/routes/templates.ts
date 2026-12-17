// Payslip templates, versioned per production. Every route is one or two small Cosmos
// calls; the PDF itself is drawn in the browser.
import express, { Request, Response } from 'express';
import { requireAuth } from '../middleware/authMiddleware';
import cosmosDbService from '../services/cosmosDbService';
import { getUserInfo } from '../services/authService';
import { cleanTemplate, SEED, Template } from '../models/Template';
import { FAKE_SEND, TEST_USER } from '../testMode';

const router = express.Router();
// On Vercel this file runs on its own (vercel.json), without index.ts's cors(); the route's
// headers answer the JSON POST's preflight.
router.options('/templates*', (_req, res) => res.sendStatus(204));
const PRODUCTION_ID = /^[A-Za-z0-9-]{1,40}$/;

/** Newest version per production, by name. */
const newest = (all: Template[]) => {
  const by = new Map<string, Template>();
  for (const t of all) if (!by.has(t.productionId) || by.get(t.productionId)!.version < t.version) by.set(t.productionId, t);
  return [...by.values()].sort((a, b) => a.name.localeCompare(b.name));
};

const failed = (res: Response, what: string, error: any) => {
  console.error(`Error ${what}:`, error);
  return res.status(500).json({ error: `Failed ${what}`, message: error?.message || 'Unknown error' });
};

// Newest version of each production, deleted ones included (flagged `deleted`).
// Seeds Matilda and Phantom v1 when the container holds no template yet.
router.get('/templates', requireAuth, async (_req: Request, res: Response) => {
  try {
    let all = await cosmosDbService.getTemplateVersions();
    if (!all.length) {
      const savedAt = new Date().toISOString();
      // Fixed ids: two first loads at once both try, one gets 409, nothing doubles.
      await Promise.all(SEED.map((t) => cosmosDbService.createTemplate({ ...t, savedAt }).catch((e) => { if (e.code !== 409) throw e; })));
      all = await cosmosDbService.getTemplateVersions();
    }
    return res.json(newest(all));
  } catch (error) {
    return failed(res, 'loading templates', error);
  }
});

router.get('/templates/:productionId/history', requireAuth, async (req: Request, res: Response) => {
  try {
    return res.json(await cosmosDbService.getTemplateVersions(req.params.productionId));
  } catch (error) {
    return failed(res, 'loading template history', error);
  }
});

// { baseVersion, template } -> writes version baseVersion + 1 (baseVersion 0 makes a new production).
router.post('/templates/:productionId', requireAuth, async (req: Request, res: Response) => {
  const { productionId } = req.params;
  const baseVersion = req.body?.baseVersion;
  if (!PRODUCTION_ID.test(productionId)) return res.status(400).json({ error: 'Bad production id.' });
  if (!Number.isInteger(baseVersion) || baseVersion < 0) return res.status(400).json({ error: 'baseVersion must be a whole number.' });
  const fields = cleanTemplate(req.body?.template);
  if (typeof fields === 'string') return res.status(400).json({ error: fields });

  try {
    const user = FAKE_SEND ? TEST_USER : await getUserInfo(req);
    if (!user) return res.status(401).json({ error: 'Not signed in.' });

    // ponytail: check-then-write, so two saves in the same instant could both take a prefix.
    // Staff are a handful of people; a unique key per prefix would close it if that changes.
    if (!fields.deleted) {
      const clash = newest(await cosmosDbService.getTemplateVersions())
        .find((t) => t.productionId !== productionId && !t.deleted && t.prefix.toLowerCase() === fields.prefix.toLowerCase());
      if (clash) return res.status(400).json({ error: `Prefix ${fields.prefix} is already used by ${clash.name}.` });
    }

    const version = baseVersion + 1;
    const doc: Template = { id: `${productionId}:${version}`, productionId, type: 'template', version,
      savedBy: user.name || user.email, savedAt: new Date().toISOString(), ...fields };
    try {
      return res.status(201).json(await cosmosDbService.createTemplate(doc));
    } catch (e: any) {
      if (e.code !== 409) throw e;
      const other = await cosmosDbService.readTemplate(productionId, version);
      return res.status(409).json({
        error: `Changed by ${other?.savedBy ?? 'someone else'} at ${other?.savedAt ?? 'an unknown time'}, reload.`,
        savedBy: other?.savedBy, savedAt: other?.savedAt,
      });
    }
  } catch (error) {
    return failed(res, 'saving the template', error);
  }
});

export default router;
