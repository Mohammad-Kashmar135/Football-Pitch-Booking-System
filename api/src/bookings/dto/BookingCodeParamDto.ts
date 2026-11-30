import { Transform, TransformFnParams } from "class-transformer";
import { IsNotEmpty, IsString, Matches } from "class-validator";
import { normalizeCode } from "../../common/normalize.util";

export class BookingCodeParamDto {
  @Transform((params: TransformFnParams) => {
    const value: unknown = params.value;
    return typeof value === "string" ? normalizeCode(value) : value;
  })
  @IsString({ message: "Booking code is required." })
  @IsNotEmpty({ message: "Booking code is required." })
  @Matches(/^PB-[A-F0-9]{16}$/, { message: "Invalid booking code." })
  code!: string;
}
