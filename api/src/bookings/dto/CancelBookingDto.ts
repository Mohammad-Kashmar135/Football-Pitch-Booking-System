import { Transform, TransformFnParams } from "class-transformer";
import { normalizePhone } from "../../common/normalize.util";
import { IsValidPhone } from "../../common/validators";

export class CancelBookingDto {
  // The phone is cleaned (spaces and dashes removed) BEFORE validation.
  @Transform((params: TransformFnParams) => {
    const value: unknown = params.value;
    return typeof value === "string" ? normalizePhone(value) : value;
  })
  @IsValidPhone({ message: "A valid phone number is required." })
  customerPhone!: string;
}
