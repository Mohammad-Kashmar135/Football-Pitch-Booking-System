export type StoredBookingStatus = "Confirmed" | "Cancelled";
export type BookingStatus = StoredBookingStatus | "Completed";

export interface StoredBooking {
  id?: string;
  code: string;
  pitchId: string;
  date: string;
  startTime: string;
  endTime: string;
  durationHours: 1 | 2;
  customerName: string;
  customerPhone: string;
  totalPrice: number;
  status: StoredBookingStatus;
  createdAt: string;
  cancelledAt?: string;
}

export interface BookingResponse extends Omit<StoredBooking, "id" | "status"> {
  pitchName: string;
  status: BookingStatus;
  canCancel: boolean;
}
