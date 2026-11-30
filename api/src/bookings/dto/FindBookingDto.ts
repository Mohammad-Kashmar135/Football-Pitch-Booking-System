import { Transform, TransformFnParams } from "class-transformer";
import { IsNotEmpty, IsString, Matches } from "class-validator";
import { normalizeCode, normalizePhone } from "../../common/normalize.util";
import { IsValidPhone } from "../../common/validators";

export class FindBookingDto {
  @Transform((params: TransformFnParams) => {
    const value: unknown = params.value;
    return typeof value === "string" ? normalizePhone(value) : value;
  })
  @IsValidPhone({ message: "A valid phone number is required." })
  customerPhone!: string;

  // The code is trimmed and uppercased BEFORE validation ('pb-4821' -> 'PB-4821').
  @Transform((params: TransformFnParams) => {
    const value: unknown = params.value;
    return typeof value === "string" ? normalizeCode(value) : value;
  })
  @IsString({ message: "Booking code is required." })
  @IsNotEmpty({ message: "Booking code is required." })
  @Matches(/^PB-[A-F0-9]{16}$/, { message: "Invalid booking code." })
  code!: string;
}
