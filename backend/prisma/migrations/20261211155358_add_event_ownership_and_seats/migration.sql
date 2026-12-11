/*
  Warnings:

  - You are about to drop the column `seatsAvailable` on the `Event` table. All the data in the column will be lost.
  - Added the required column `availableSeats` to the `Event` table without a default value. This is not possible if the table is not empty.
  - Added the required column `organizerId` to the `Event` table without a default value. This is not possible if the table is not empty.
  - Added the required column `totalSeats` to the `Event` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Event" DROP COLUMN "seatsAvailable",
ADD COLUMN     "availableSeats" INTEGER NOT NULL,
ADD COLUMN     "organizerId" UUID NOT NULL,
ADD COLUMN     "totalSeats" INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
