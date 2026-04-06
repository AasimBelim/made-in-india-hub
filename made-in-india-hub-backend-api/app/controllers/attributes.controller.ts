import { Request, Response } from "express";
import db from "@/db/db";
import { productAttributeOptions, productAttributes } from "@/db/schema";
import { eq, sql } from "drizzle-orm";


// 1. Create attribute with multiple options
export async function createAttribute(req: Request, res: Response) {
  try {
    const { name, slug, dataType, storeId, isRequired, options, defaultValue } = req.body;
    // Prevent adding options if dataType is 'text'
    if (dataType === 'text' && options && Array.isArray(options) && options.length > 0) {
      return res.status(400).json({ error: "Cannot add options for attribute with dataType 'text'" });
    }
    const [attribute] = await db.insert(productAttributes).values({
      name,
      slug,
      dataType,
      storeId,
      isRequired,
      defaultValue,
    }).returning();
    let createdOptions: any[] = [];
    if (options && Array.isArray(options) && dataType !== 'text') {
      createdOptions = await db.insert(productAttributeOptions).values(
        options.map((opt: any) => ({
          attributeId: attribute.id,
          value: opt.value,
          slug: opt.slug,
          sortOrder: opt.sortOrder || 0,
        }))
      ).returning();
    }
    res.status(201).json({ attribute, options: createdOptions });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
}

// 2. Update attribute
export async function updateAttribute(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const {
      name,
      slug,
      dataType,
      storeId,
      isRequired,
      defaultValue,
      options
    } = req.body;

    const parsedId = Number(id);
    if (!parsedId) {
      return res.status(400).json({ error: "Invalid attribute id" });
    }


    await db.transaction(async (tx) => {
      // 1️⃣ Check attribute exists
      const attributeArr = await tx.select().from(productAttributes).where(eq(productAttributes.id, parsedId));
      const existingAttribute = attributeArr[0];
      if (!existingAttribute) {
        throw new Error("Attribute not found");
      }

      // 2️⃣ Update attribute
      await tx.update(productAttributes)
        .set({
          name,
          slug,
          dataType,
          storeId,
          isRequired,
          defaultValue
        })
        .where(eq(productAttributes.id, parsedId));

      // 3️⃣ If not select/multiselect → delete all options
      if (!["select", "multiselect"].includes(dataType)) {
        await tx.delete(productAttributeOptions)
          .where(eq(productAttributeOptions.attributeId, parsedId));
        return;
      }

      if (!Array.isArray(options)) return;

      // Fetch existing options for this attribute
      const existingOptions = await tx.select().from(productAttributeOptions).where(eq(productAttributeOptions.attributeId, parsedId));

      // Map by value for easier comparison (case-insensitive)
      const existingMap = new Map();
      for (const o of existingOptions) {
        existingMap.set(o.value.toLowerCase(), o);
      }

      // Build a set of incoming values (case-insensitive)
      const incomingValues = new Set(options.map(o => o.value.toLowerCase()));

      // 4️⃣ Delete removed options (those in DB but not in incoming array)
      const toDelete = existingOptions.filter(o => !incomingValues.has(o.value.toLowerCase()));
      if (toDelete.length) {
        const { inArray } = await import("drizzle-orm");
        await tx.delete(productAttributeOptions)
          .where(inArray(productAttributeOptions.id, toDelete.map(o => o.id)));
      }

      // 5️⃣ Upsert logic (Add / Update, preserve existing if value matches)
      const finalOptions = [];
      for (const [i, opt] of options.entries()) {
        const valueKey = opt.value.toLowerCase();
        const existing = existingMap.get(valueKey);
        if (existing) {
          // Update if needed (slug or value changed)
          await tx.update(productAttributeOptions)
            .set({
              value: opt.value,
              slug: opt.slug ?? opt.value.toLowerCase().replace(/\s+/g, "-"),
              sortOrder: i + 1
            })
            .where(eq(productAttributeOptions.id, existing.id));
          finalOptions.push({ id: existing.id });
        } else {
          // Insert new
          const [inserted] = await tx.insert(productAttributeOptions)
            .values({
              attributeId: parsedId,
              value: opt.value,
              slug: opt.slug ?? opt.value.toLowerCase().replace(/\s+/g, "-"),
              sortOrder: i + 1
            })
            .returning();
          finalOptions.push({ id: inserted.id });
        }
      }
    });

    return res.json({ message: "Attribute updated successfully" });

  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return res.status(500).json({ error: message });
  }
}

// 3. Get all attributes with their options
export async function getAllAttributes(req: Request, res: Response) {
  try {
    const attributes = await db.select().from(productAttributes);
    const options = await db.select().from(productAttributeOptions);
    const attributesWithOptions = attributes.map(attr => ({
      ...attr,
      options: options.filter(opt => opt.attributeId === attr.id),
    }));
    res.json(attributesWithOptions);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
}

// 4. Delete attribute and its options (cascade)
export async function deleteAttribute(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const parsedId = Number(id);
    if (!parsedId) {
      return res.status(400).json({ error: "Invalid attribute id" });
    }
    // Delete options first
    await db.delete(productAttributeOptions).where(eq(productAttributeOptions.attributeId, parsedId));
    // Then delete attribute
    await db.delete(productAttributes).where(eq(productAttributes.id, parsedId));
    res.json({ message: "Attribute and its options deleted" });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
}
