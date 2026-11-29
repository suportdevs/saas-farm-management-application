import { Router } from 'express';
import { catalogPath } from '@kit/shared';
import { catalogRouter } from '../../catalog';
import { catalogs } from '../services/catalog-definitions';

/** Mounted at /api/farms — each product catalog at /api/farms/:farm/products/<resource> (endpoints: see catalog/routes). */
export const router = Router();

for (const catalog of catalogs) router.use(`/:farm/${catalogPath(catalog.resource)}`, catalogRouter(catalog));
