/** Static pitch catalogue. Bookings are persisted in PostgreSQL. */
export const CURRENCY = "USD";

export interface SeedPitch {
  id: string;
  name: string;
  type: "5-a-side" | "7-a-side";
  description: string;
  surface: string;
  normalPricePerHour: number;
  peakPricePerHour: number;
  openingTime: string;
  closingTime: string;
}

export const SEED_PITCHES: SeedPitch[] = [
  {
    id: "pitch-a",
    name: "SAAD",
    type: "5-a-side",
    description: "Compact indoor pitch, ideal for quick matches with friends.",
    surface: "Artificial grass",
    normalPricePerHour: 20,
    peakPricePerHour: 30,
    openingTime: "08:00",
    closingTime: "23:00",
  },
  {
    id: "pitch-b",
    name: "OMAR",
    type: "5-a-side",
    description: "Outdoor 5-a-side pitch with floodlights for evening games.",
    surface: "Artificial grass",
    normalPricePerHour: 18,
    peakPricePerHour: 28,
    openingTime: "08:00",
    closingTime: "23:00",
  },
  {
    id: "pitch-c",
    name: "MAHOGARA",
    type: "7-a-side",
    description:
      "Mid-size pitch for bigger groups, with seating along the side.",
    surface: "Artificial grass",
    normalPricePerHour: 35,
    peakPricePerHour: 50,
    openingTime: "08:00",
    closingTime: "23:00",
  },
  {
    id: "pitch-d",
    name: "DREAM SPORT",
    type: "7-a-side",
    description: "Premium 7-a-side pitch with the best surface and lighting.",
    surface: "Premium turf",
    normalPricePerHour: 40,
    peakPricePerHour: 60,
    openingTime: "09:00",
    closingTime: "23:00",
  },
];
