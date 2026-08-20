import { Router, type IRouter } from "express";
import healthRouter from "./health";
import underwritingRouter from "./underwriting";

const router: IRouter = Router();

router.use(healthRouter);
router.use(underwritingRouter);

export default router;
