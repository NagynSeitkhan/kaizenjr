-- CreateTable
CREATE TABLE "FunSave" (
    "key" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FunSave_pkey" PRIMARY KEY ("key")
);
