export interface CreateCategoryInput {
  name: string;
  description?: string | null;
  imageId?: number | null;
  bannerImageId?: number | null;
  parentCategoryId?: number;
}

export interface UpdateCategoryInput {
  name?: string;
  description?: string | null;
  imageId?: number | null;
  bannerImageId?: number | null;
  parentCategoryId?: number | null;
}
