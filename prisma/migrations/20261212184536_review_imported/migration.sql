-- AlterTable
ALTER TABLE "Review" ADD COLUMN     "authorName" TEXT,
ADD COLUMN     "source" TEXT,
ALTER COLUMN "userId" DROP NOT NULL,
ALTER COLUMN "updatedAt" DROP DEFAULT;
