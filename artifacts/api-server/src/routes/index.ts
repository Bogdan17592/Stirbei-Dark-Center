import { Router, type IRouter } from "express";
import coworkingRouter from "./coworking-booking";
import healthRouter from "./health";

const router: IRouter = Router();

router.use(healthRouter);
router.use(coworkingRouter);

export default router;
