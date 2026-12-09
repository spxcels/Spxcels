import {
  Body,
  Controller,
  Post,
  UseGuards,
} from "@nestjs/common";

import { JwtAuthGuard } from "../../../auth/jwt-auth.guard";

import { OrganizerService } from "./organizer.service";

import {
  OrganizeSpecificationsDto,
} from "./dto";

import type {
  ParserResult,
} from "./parser/parser.types";

@Controller("products/phones/organizer")
@UseGuards(JwtAuthGuard)
export class OrganizerController {
  constructor(
    private readonly organizerService: OrganizerService,
  ) {}

  @Post("preview")
  preview(
    @Body()
    dto: OrganizeSpecificationsDto,
  ): ParserResult {
    return this.organizerService.organize(
      dto.raw,
    );
  }
}