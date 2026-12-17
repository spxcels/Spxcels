import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from "@nestjs/common";
import type { UploadApiResponse } from "cloudinary";

import { CloudinaryService } from "../../cloudinary/cloudinary.service";
import { PrismaService } from "../../prisma/prisma.service";
import { validateAdminAvatarFile } from "./admin-avatar.validation";

const SAFE_AVATAR_PROFILE_SELECT = {
  id: true,
  email: true,
  name: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class AdminAvatarService {
  private readonly logger = new Logger(
    AdminAvatarService.name,
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  async upload(
    userId: number,
    file: Express.Multer.File | undefined,
  ) {
    const validationError =
      validateAdminAvatarFile(file);

    if (validationError || !file) {
      throw new BadRequestException(
        validationError ?? "Choose a profile photo to upload.",
      );
    }

    const admin = await this.prisma.admin.findUnique({
      where: { id: userId },
      select: {
        id: true,
        avatarPublicId: true,
      },
    });

    if (!admin) {
      throw new UnauthorizedException("User not found");
    }

    let uploaded: UploadApiResponse;

    try {
      uploaded =
        await this.cloudinaryService.uploadAdminAvatar(
          file,
          admin.id,
        );
    } catch (error) {
      this.logger.error(
        `Cloudinary avatar upload failed for admin ${admin.id}`,
        error instanceof Error ? error.stack : undefined,
      );

      throw new InternalServerErrorException(
        "Unable to upload your profile photo. Please try again.",
      );
    }

    try {
      return await this.prisma.admin.update({
        where: { id: admin.id },
        data: {
          avatarUrl: uploaded.secure_url,
          avatarPublicId: uploaded.public_id,
        },
        select: SAFE_AVATAR_PROFILE_SELECT,
      });
    } catch (error) {
      this.logger.error(
        `Failed to save avatar metadata for admin ${admin.id}`,
        error instanceof Error ? error.stack : undefined,
      );

      // A first avatar that never reached the database is safe to
      // remove. A replacement uses the same stable public ID, so
      // deleting it here could destroy the previous avatar too.
      if (!admin.avatarPublicId) {
        try {
          await this.cloudinaryService.deleteAdminAvatar(
            uploaded.public_id,
          );
        } catch (cleanupError) {
          this.logger.error(
            `Failed to clean up orphaned avatar ${uploaded.public_id}`,
            cleanupError instanceof Error
              ? cleanupError.stack
              : undefined,
          );
        }
      }

      throw new InternalServerErrorException(
        "Unable to save your profile photo. Please try again.",
      );
    }
  }

  async remove(userId: number) {
    const admin = await this.prisma.admin.findUnique({
      where: { id: userId },
      select: {
        id: true,
        avatarPublicId: true,
      },
    });

    if (!admin) {
      throw new UnauthorizedException("User not found");
    }

    let updated;

    try {
      updated = await this.prisma.admin.update({
        where: { id: admin.id },
        data: {
          avatarUrl: null,
          avatarPublicId: null,
        },
        select: SAFE_AVATAR_PROFILE_SELECT,
      });
    } catch (error) {
      this.logger.error(
        `Failed to clear avatar metadata for admin ${admin.id}`,
        error instanceof Error ? error.stack : undefined,
      );

      throw new InternalServerErrorException(
        "Unable to remove your profile photo. Please try again.",
      );
    }

    if (admin.avatarPublicId) {
      try {
        await this.cloudinaryService.deleteAdminAvatar(
          admin.avatarPublicId,
        );
      } catch (error) {
        // The database is the source of truth and has already been
        // cleared. The stable public ID will be overwritten by the
        // next upload if Cloudinary cleanup has to be retried later.
        this.logger.error(
          `Failed to delete Cloudinary avatar ${admin.avatarPublicId}`,
          error instanceof Error ? error.stack : undefined,
        );
      }
    }

    return updated;
  }
}
