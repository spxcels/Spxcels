import {
  Controller,
  Delete,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";

import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import type { AuthenticatedRequest } from "../../types/auth-request";
import { AdminAvatarService } from "./admin-avatar.service";
import { MAX_ADMIN_AVATAR_BYTES } from "./admin-avatar.validation";

@Controller("admin/profile/avatar")
@UseGuards(JwtAuthGuard)
export class AdminAvatarController {
  constructor(
    private readonly adminAvatarService: AdminAvatarService,
  ) {}

  @Post()
  @UseInterceptors(
    FileInterceptor("avatar", {
      limits: {
        fileSize: MAX_ADMIN_AVATAR_BYTES,
        files: 1,
      },
    }),
  )
  uploadAvatar(
    @Req() req: AuthenticatedRequest,
    @UploadedFile()
    file: Express.Multer.File | undefined,
  ) {
    return this.adminAvatarService.upload(
      req.user.id,
      file,
    );
  }

  @Delete()
  removeAvatar(@Req() req: AuthenticatedRequest) {
    return this.adminAvatarService.remove(req.user.id);
  }
}
