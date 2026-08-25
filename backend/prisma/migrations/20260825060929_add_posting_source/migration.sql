-- AlterTable
ALTER TABLE "JobPosting" ADD COLUMN     "applyUrl" TEXT,
ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'internal';
