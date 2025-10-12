import { prisma } from "@/lib/prisma";

/**
 * Generate a URL-safe slug from a business name
 */
export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "") // Remove special characters
    .replace(/[\s_-]+/g, "-") // Replace spaces and underscores with hyphens
    .replace(/^-+|-+$/g, ""); // Remove leading/trailing hyphens
}

/**
 * Generate a unique slug by appending a number if necessary
 */
export async function generateUniqueSlug(name: string): Promise<string> {
  let slug = generateSlug(name);

  if (!slug) {
    // If slug is empty after sanitization, use a default
    slug = "business";
  }

  let counter = 1;
  let uniqueSlug = slug;

  while (true) {
    const existing = await prisma.business.findUnique({
      where: { slug: uniqueSlug },
    });

    if (!existing) {
      return uniqueSlug;
    }

    uniqueSlug = `${slug}-${counter}`;
    counter++;
  }
}
