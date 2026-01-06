import { Router, type Request } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { userController } from "../controllers/user.controller";
import { authenticateToken } from "../middleware/auth.middleware";

const router = Router();

const storage = multer.diskStorage({
  destination: (req: Request, _file: Express.Multer.File, cb) => {
    const userId = req.user?.id;
    const baseDir = path.join(process.cwd(), "uploads", "avatars", userId ?? "anonymous");
    fs.mkdirSync(baseDir, { recursive: true });
    cb(null, baseDir);
  },
  filename: (_req: Request, file: Express.Multer.File, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `avatar-${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req: Request, file: Express.Multer.File, cb) => {
    const allowed = ["image/jpeg", "image/png"];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("Only jpg/png images are allowed"));
    }
    cb(null, true);
  }
});

router.get("/:username", userController.getUserProfile);
router.put("/:username", authenticateToken, userController.updateUserProfile);
router.post("/:username/avatar", authenticateToken, upload.single("avatar"), userController.uploadAvatar);
router.put("/:username/follow", authenticateToken, userController.followUser);
router.delete("/:username/follow", authenticateToken, userController.unfollowUser);
router.get("/:username/followers", userController.getFollowers);
router.get("/:username/following", userController.getFollowing);

export default router;
