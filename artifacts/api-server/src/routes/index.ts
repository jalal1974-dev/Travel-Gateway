import { Router, type IRouter } from "express";
import healthRouter from "./health";
import adminRouter from "./admin";
import destinationsRouter from "./destinations";
import hotelsRouter from "./hotels";
import pricingSettingsRouter from "./pricing-settings";
import charterFlightsRouter from "./charter-flights";
import publicRouter from "./public";

const router: IRouter = Router();

router.use(healthRouter);
router.use(adminRouter);
router.use(destinationsRouter);
router.use(hotelsRouter);
router.use(pricingSettingsRouter);
router.use(charterFlightsRouter);
router.use(publicRouter);

export default router;
