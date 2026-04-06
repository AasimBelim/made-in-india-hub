import { Response } from 'express';
import db from '../../db/db';
import { categories, mediaLibrary, products } from '../../db/schema';
import { eq, inArray, sql, isNull } from 'drizzle-orm';
import { AuthRequest } from '../types/express.types';
import { CreateCategoryInput, UpdateCategoryInput } from '../types/categories.types';
import { handleMediaUpload } from '../helpers/media.helper';

// Fetch all categories and structure them in a hierarchical tree
export const getAllCategories = async (
  req: AuthRequest,
  res: Response
): Promise<Response> => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // Step 1a: Get total count of parent categories
    const totalCountRows = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(categories)
      .where(isNull(categories.parentCategoryId));
    const totalCount = totalCountRows[0]?.count ? Number(totalCountRows[0].count) : 0;
    const totalPages = Math.ceil(totalCount / limit) || 1;

    // Step 1b: Get paginated parent categories
    const parentCategories = await db
      .select()
      .from(categories)
      .where(isNull(categories.parentCategoryId))
      .limit(limit)
      .offset(offset);

    if (!parentCategories.length) {
      return res.json({
        status: false,
        message: "No categories found",
        data: [],
        page,
        limit,
        totalPages,
        totalCount,
      });
    }

    const parentIds = parentCategories.map((p) => p.id);

    // ✅ Step 2: Fetch children for those parents
    const childCategories = await db
      .select()
      .from(categories)
      .where(inArray(categories.parentCategoryId, parentIds));

    // Merge parents + children
    const allCategories = [...parentCategories, ...childCategories];

  // No imageId or bannerImageId in schema, so skip media lookup

    // ✅ Step 4: Item counts
    const itemCountRows = await db
      .select({
        categoryId: products.categoryId,
        count: sql<number>`COUNT(*)`,
      })
      .from(products)
      .where(inArray(products.categoryId, allCategories.map((c) => c.id)))
      .groupBy(products.categoryId);

    const itemCounts = new Map<number, number>();
    itemCountRows.forEach((row) => {
      itemCounts.set(Number(row.categoryId), Number(row.count));
    });

    // ✅ Step 5: Build tree structure
    const childrenMap = new Map<number, any[]>();

    childCategories.forEach((child) => {
      const parentId = child.parentCategoryId!;
      if (!childrenMap.has(parentId)) {
        childrenMap.set(parentId, []);
      }
      childrenMap.get(parentId)!.push({
        id: child.id,
        name: child.name,
        description: child.description,
        parentCategoryId: child.parentCategoryId,
        createdAt: child.createdAt,
        itemCount: itemCounts.get(child.id) || 0,
      });
    });

    const structuredData = parentCategories.map((parent) => ({
      id: parent.id,
      name: parent.name,
      description: parent.description,
      parentCategoryId: parent.parentCategoryId,
      createdAt: parent.createdAt,
      itemCount: itemCounts.get(parent.id) || 0,
      children: childrenMap.get(parent.id) || [],
    }));

    return res.json({
      status: true,
      message: "Categories fetched successfully",
      page,
      limit,
      totalPages,
      totalCount,
      data: structuredData,
    });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return res.status(500).json({
      status: false,
      message:
        error instanceof Error
          ? error.message
          : "Internal server error",
    });
  }
};

// Create a new category with image uploads
export const createCategory = async (
  req: AuthRequest,
  res: Response
): Promise<Response> => {
  try {
  const { name, description, parentCategoryId } = req.body as CreateCategoryInput & any;
    // Validate required fields
    if (!name || typeof name !== 'string' || name.trim() === '') {
      return res.status(400).json({
        status: false,
        message: 'Category name is required',
      });
    }

    // Check if category name already exists
    const existingCategory = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.name, name.trim()))
      .limit(1);

    if (existingCategory.length > 0) {
      return res.status(409).json({
        status: false,
        message: 'Category with this name already exists',
      });
    }

    // Validate parent category if provided
    if (parentCategoryId !== undefined && parentCategoryId !== null && parentCategoryId !== 0) {
      const parentExists = await db
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.id, parentCategoryId))
        .limit(1);

      if (parentExists.length === 0) {
        return res.status(400).json({
          status: false,
          message: 'Parent category not found',
        });
      }
    }

    const categoryData: any = {
      name: name.trim(),
      description: description?.trim() || null,
      parentCategoryId:
        parentCategoryId !== undefined && parentCategoryId !== null && parentCategoryId !== 0
          ? parentCategoryId
          : null,
    };

    const newCategory = await db
      .insert(categories)
      .values(categoryData)
      .returning();

    return res.status(201).json({
      status: true,
      message: 'Category created successfully',
      data: newCategory[0],
    });
  } catch (error) {
    console.error('Error creating category:', error);
    return res.status(500).json({
      status: false,
      message: error instanceof Error ? error.message : 'Internal server error',
    });
  }
};

// Update an existing category
export const updateCategory = async (
  req: AuthRequest,
  res: Response
): Promise<Response> => {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ status: false, message: 'Category ID is required' });
    }

  const { name, description, parentCategoryId } = req.body as UpdateCategoryInput & any;

    // Validate name
    if (name !== undefined && typeof name === 'string' && name.trim() === '') {
      return res.status(400).json({ status: false, message: 'Category name is required' });
    }

    const updateData: any = {};

    if (name !== undefined) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description ?? null;
    
  // No image or bannerImage logic, as not present in schema
    
    if (parentCategoryId !== undefined) {
      updateData.parentCategoryId =
        parentCategoryId !== undefined && parentCategoryId !== null && parentCategoryId !== 0
          ? parentCategoryId
          : null; // ROOT = null
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ status: false, message: 'No data provided for update' });
    }

    // Prevent setting parent to itself
    if (updateData.parentCategoryId === id) {
      return res.status(400).json({
        status: false,
        message: 'Category cannot be parent of itself',
      });
    }

    // Validate parent category hookup (and prevent circular reference)
    if (updateData.parentCategoryId !== undefined && updateData.parentCategoryId !== null) {
      let currentParentId = updateData.parentCategoryId;

      while (currentParentId) {
        if (currentParentId === id) {
          return res.status(400).json({
            status: false,
            message: 'Circular category hierarchy detected',
          });
        }

        const parent = await db
          .select({ parentCategoryId: categories.parentCategoryId })
          .from(categories)
          .where(eq(categories.id, currentParentId))
          .limit(1);

        if (!parent || parent.length === 0) {
          return res.status(400).json({
            status: false,
            message: 'Parent category not found',
          });
        }

        currentParentId = parent[0].parentCategoryId;
      }
    }

    // Ensure name uniqueness
    if (updateData.name) {
      const nameConflict = await db
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.name, updateData.name))
        .limit(1);

      if (nameConflict.length > 0 && nameConflict[0].id !== id) {
        return res.status(409).json({
          status: false,
          message: 'Another category with this name already exists',
        });
      }
    }

  // No media ID validation needed

    const updated = await db
      .update(categories)
      .set(updateData)
      .where(eq(categories.id, id))
      .returning();

    if (!updated || updated.length === 0) {
      return res.status(404).json({ status: false, message: 'Category not found' });
    }

    return res.json({
      status: true,
      message: 'Category updated successfully',
      data: updated[0],
    });
  } catch (error) {
    console.error('Error updating category:', error);
    return res.status(500).json({
      status: false,
      message: error instanceof Error ? error.message : 'Internal server error',
    });
  }
};

// Delete a category
export const deleteCategory = async (req: AuthRequest, res: Response): Promise<Response> => {
  try {
    const id = parseInt(req.params.id as string);
    if (!id) return res.status(400).json({ status: false, message: 'Category ID is required' });

    // Ensure the category exists
    const rows = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, id)).limit(1);
    if (!rows || rows.length === 0) return res.status(404).json({ status: false, message: 'Category not found' });

    // Collect this category and all descendant category IDs (BFS)
    const idsToCheck: number[] = [];
    const queue: number[] = [id];

    while (queue.length > 0) {
      const current = queue.shift() as number;
      idsToCheck.push(current);

      const children = await db
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.parentCategoryId, current));

      if (children && children.length > 0) {
        for (const c of children) queue.push(c.id);
      }
    }

    if (idsToCheck.length === 0) {
      return res.status(404).json({ status: false, message: 'Category not found' });
    }

    // Check if any of the categories or subcategories have associated products

    const productCount = await db
      .select({ count: sql`COUNT(*)` })
      .from(products)
      .where(inArray(products.categoryId, idsToCheck));

    const count = Number((productCount && productCount[0] && (productCount[0] as { count: any }).count) || 0);
    if (count > 0) {
      return res.status(400).json({
        status: false,
        message: 'Cannot delete category or its subcategories as they have associated products',
      });
    }

    // Delete all collected categories in one operation
    await db.delete(categories).where(inArray(categories.id, idsToCheck));

    return res.json({
      status: true,
      message: 'Category and its subcategories deleted successfully',
      data: { deletedCount: idsToCheck.length },
    });
  } catch (error) {
    console.error('Error deleting category:', error);
    return res.status(500).json({
      status: false,
      message: error instanceof Error ? error.message : 'Internal server error',
    });
  }
};
