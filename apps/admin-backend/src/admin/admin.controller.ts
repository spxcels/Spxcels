import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Patch,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import type { Response } from "express";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import type { AuthenticatedRequest } from "../types/auth-request";
import { AdminService } from "./admin.service";
import { UpdateProfileDto } from "./dto";

@Controller("admin")
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get("settings/database/status")
  async getDatabaseStatus(
    @Res({ passthrough: true }) res: Response,
  ) {
    const status =
      await this.adminService.getDatabaseStatus();

    res.status(
      status.connected
        ? HttpStatus.OK
        : HttpStatus.SERVICE_UNAVAILABLE,
    );

    return status;
  }

  @UseGuards(JwtAuthGuard)
  @Get("profile")
  getProfile(@Req() req: AuthenticatedRequest) {
    return req.user;
  }

  @UseGuards(JwtAuthGuard)
  @Patch("profile")
  updateProfile(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.adminService.updateProfile(
      req.user.id,
      dto,
    );
  }
}
