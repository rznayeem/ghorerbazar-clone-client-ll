import { Router } from 'express';
import catchAsync from '../../utils/catchAsync.js';
import sendResponse from '../../utils/sendResponse.js';
import AppError from '../../errors/AppError.js';
import { Combo } from './combo.model.js';
import { verifyAuth, verifyRole } from '../../middlewares/verifyAuth.js';
import { triggerClientRevalidation } from '../../lib/revalidateClient.js';

const router = Router();

router.get(
  '/',
  catchAsync(async (_req, res) => {
    const combos = await Combo.find({ isDeleted: false, status: 'active' }).sort('sortOrder createdAt').lean();
    sendResponse(res, { statusCode: 200, success: true, data: combos });
  }),
);

router.get(
  '/slug/:slug',
  catchAsync(async (req, res) => {
    const combo = await Combo.findOne({ slug: req.params.slug, isDeleted: false }).lean();
    if (!combo) throw new AppError(404, 'Combo offer not found');
    sendResponse(res, { statusCode: 200, success: true, data: combo });
  }),
);

router.post(
  '/',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const created = await Combo.create(req.body);
    void triggerClientRevalidation('combos');
    sendResponse(res, { statusCode: 201, success: true, message: 'Combo created', data: created });
  }),
);

router.put(
  '/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const updated = await Combo.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) throw new AppError(404, 'Combo not found');
    void triggerClientRevalidation('combos');
    sendResponse(res, { statusCode: 200, success: true, message: 'Combo updated', data: updated });
  }),
);

router.delete(
  '/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    await Combo.findByIdAndUpdate(req.params.id, { isDeleted: true });
    void triggerClientRevalidation('combos');
    sendResponse(res, { statusCode: 200, success: true, message: 'Combo deleted' });
  }),
);

export const combosRoutes = router;
