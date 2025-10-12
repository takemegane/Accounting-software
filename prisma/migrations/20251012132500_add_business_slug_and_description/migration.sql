-- AlterTable
ALTER TABLE "Business" ADD COLUMN "slug" TEXT NOT NULL DEFAULT '',
ADD COLUMN "description" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Business_slug_key" ON "Business"("slug");

-- CreateIndex
CREATE INDEX "Business_slug_idx" ON "Business"("slug");
