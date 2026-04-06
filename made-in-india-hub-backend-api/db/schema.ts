import { boolean, date, integer, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";


// Product Attributes System
export const productAttributes = pgTable("product_attributes", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull(), // Color, Size, RAM
    slug: text("slug").notNull(),
    dataType: text("data_type").notNull(), // string | number | boolean | select
    defaultValue: text("default_value"), // Optional default value for the attribute
    storeId: integer("store_id").references(() => stores.id, { onDelete: "cascade" }), // If null = global attribute
    isRequired: boolean("is_required").default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const productAttributeOptions = pgTable("product_attribute_options", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    attributeId: integer("attribute_id").notNull().references(() => productAttributes.id, { onDelete: "cascade" }),
    value: text("value").notNull(), // Red, Blue, 8GB
    slug: text("slug"),
    sortOrder: integer("sort_order").default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const productAttributeAssignments = pgTable("product_attribute_assignments", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    attributeId: integer("attribute_id").notNull().references(() => productAttributes.id, { onDelete: "cascade" }),
    optionId: integer("option_id").references(() => productAttributeOptions.id, { onDelete: "cascade" }), // If select type → use optionId
    customValue: text("custom_value"), // If text/number type → use customValue
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const userRoles = pgEnum("user_roles", ["admin", "user"]);
export const productStatuses = pgEnum("product_statuses", ["active", "rejected", "pending"]);

export const users = pgTable("users", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userName: text("user_name").notNull(),
    email: text("email").notNull().unique(),
    phoneNumber: text("phone_number").notNull(),
    password: text("password").notNull(),
    firstName: text("first_name"),
    lastName: text("last_name"),
    createdAt: date("created_at").notNull().defaultNow(),
    status: boolean("status").notNull().default(true), // Active/Inactive status
});

export const roles = pgTable("roles", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    roleName: text("role_name").notNull().unique()
});

export const userRolesMapping = pgTable("user_roles_mapping", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    roleId: integer("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
});

export const mediaLibrary = pgTable("media_library", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    fileName: text("file_name").notNull(),
    fileUrl: text("file_url").notNull(),
    mimeType: text("mime_type").notNull(), // image/jpeg, image/png, image/webp
    fileSize: integer("file_size").notNull(), // File size in bytes
    // Image Dimensions
    width: integer("width"), // Image width in pixels
    height: integer("height"), // Image height in pixels

    // Additional Metadata
    altText: text("alt_text"), // SEO and accessibility
    title: text("title"), // Optional title for the image
    description: text("description"), // Optional description

    // Usage Tracking
    uploadedBy: integer("uploaded_by").references(() => users.id),
    createdAt: date("created_at").notNull().defaultNow(),
});

export const stores = pgTable("stores", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    storeName: text("store_name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    logoImageId: integer("logo_image_id").references(() => mediaLibrary.id, { onDelete: "set null" }),
    bannerImageId: integer("banner_image_id").references(() => mediaLibrary.id, { onDelete: "set null" }),
    status: boolean("status").notNull().default(true),
    createdAt: date("created_at").notNull().defaultNow(),
});

export const storeMeta = pgTable("store_meta", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    storeId: integer("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
    metaKey: text("meta_key").notNull(),
    metaValue: text("meta_value"),
});

export const storeUsers = pgTable("store_users", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    storeId: integer("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    roleId: integer("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }), // Updated field
    createdAt: date("created_at").notNull().defaultNow(),
});

export const categories = pgTable("categories", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull().unique(),
    description: text("description"),
    parentCategoryId: integer("parent_category_id").default(0),
    createdAt: date("created_at").notNull().defaultNow(),
});

export const options = pgTable("options", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    optionKey: text("option_key").notNull().unique(),
    optionValue: text("option_value"),
});

export const products = pgTable("products", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),

    // Basic details
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    shortDescription: text("short_description"),

    // Relations
    storeId: integer("store_id")
        .notNull()
        .references(() => stores.id, { onDelete: "cascade" }),

    categoryId: integer("category_id")
        .references(() => categories.id, { onDelete: "set null" }),

    createdBy: integer("created_by")
        .references(() => users.id, { onDelete: "set null" }),

    // Pricing & Inventory
    price: integer("price").notNull(), // smallest unit (paise / cents)
    compareAtPrice: integer("compare_at_price"),
    stock: integer("stock").notNull().default(0),
    sku: text("sku").unique(),

    // Media (media_library)
    featuredImageId: integer("featured_image_id")
        .references(() => mediaLibrary.id, { onDelete: "set null" }),

    // Status
    productStatus: productStatuses("product_status")
        .notNull()
        .default("pending"),

    status: boolean("status").notNull().default(true),

    // SEO
    metaTitle: text("meta_title"),
    metaDescription: text("meta_description"),

    createdAt: date("created_at").notNull().defaultNow(),
});

// Table to track how many times a customer checks/reviews their product
export const productReviewViews = pgTable("product_review_views", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    storeId: integer("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }), // Nullable for anonymous views
    ipAddress: text("ip_address"),
    viewCount: integer("view_count").notNull().default(1),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Inquiry status enum and product inquiries table (added at the end)
export const inquiryStatus = pgEnum("inquiry_status", [
    "pending",
    "answered",
    "closed"
]);

export const productInquiries = pgTable("product_inquiries", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    storeId: integer("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
    // If logged in user
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    // If guest user
    guestName: text("guest_name"),
    guestEmail: text("guest_email"),
    guestPhone: text("guest_phone"),
    // Inquiry details
    message: text("message").notNull(),
    status: inquiryStatus("status").default("pending"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
