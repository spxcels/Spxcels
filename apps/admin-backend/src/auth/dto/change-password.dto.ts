import {
  IsString,
  MinLength,
} from "class-validator";

import { IsStrongAdminPassword } from "../password-policy";

export class ChangePasswordDto {
  @IsString()
  @MinLength(1)
  oldPassword!: string;

  @IsString()
  @IsStrongAdminPassword()
  newPassword!: string;
}
