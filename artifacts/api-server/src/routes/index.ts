import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import categoriesRouter from "./categories";
import productsRouter from "./products";
import cartRouter from "./cart";
import ordersRouter from "./orders";
import paymentsRouter from "./payments";
import usersRouter from "./users";
import dashboardRouter from "./dashboard";
import reviewsRouter from "./reviews";
import wishlistRouter from "./wishlist";
import couponsRouter from "./coupons";
import notificationsRouter from "./notifications";
import returnsRouter from "./returns";
import searchRouter from "./search";
import compareRouter from "./compare";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(categoriesRouter);
router.use(productsRouter);
router.use(cartRouter);
router.use(ordersRouter);
router.use(paymentsRouter);
router.use(usersRouter);
router.use(dashboardRouter);
router.use(reviewsRouter);
router.use(wishlistRouter);
router.use(couponsRouter);
router.use(notificationsRouter);
router.use(returnsRouter);
router.use(searchRouter);
router.use(compareRouter);

export default router;
