import { Module } from "@nestjs/common";

import { CloudinaryModule } from "../cloudinary/cloudinary.module";
import { PrismaService } from "../prisma/prisma.service";
import { AdminController } from "./admin.controller";
import { AdminService } from "./admin.service";
import { AdminAvatarController } from "./avatar/admin-avatar.controller";
import { AdminAvatarService } from "./avatar/admin-avatar.service";

@Module({
  imports: [CloudinaryModule],
  controllers: [
    AdminController,
    AdminAvatarController,
  ],
  providers: [
    AdminService,
    AdminAvatarService,
    PrismaService,
  ],
})
export class AdminModule {}