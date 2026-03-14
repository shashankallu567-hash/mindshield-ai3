import { Router, type IRouter } from "express";
import healthRouter from "./health";
import mindshieldRouter from "./mindshield";
import mindshieldExtrasRouter from "./mindshieldExtras";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/mindshield", mindshieldRouter);
router.use("/mindshield", mindshieldExtrasRouter);

export default router;
