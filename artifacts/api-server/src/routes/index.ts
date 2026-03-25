import { Router, type IRouter } from "express";
import healthRouter from "./health";
import zonesRouter from "./zones";
import resourcesRouter from "./resources";
import simulationRouter from "./simulation";
import aiRouter from "./ai-routes";

const router: IRouter = Router();

router.use(healthRouter);
router.use(zonesRouter);
router.use(resourcesRouter);
router.use(simulationRouter);
router.use(aiRouter);

export default router;
