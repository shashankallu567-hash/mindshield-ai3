import { Router, type IRouter } from "express";
import healthRouter from "./health";
import mindshieldRouter from "./mindshield";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/mindshield", mindshieldRouter);

export default router;
