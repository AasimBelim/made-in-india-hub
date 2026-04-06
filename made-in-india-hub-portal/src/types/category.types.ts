export type CategoryStatus = "Active" | "Inactive";

export interface Category {
  id: number;
  name: string;
  slug: string;
  status: CategoryStatus;
}