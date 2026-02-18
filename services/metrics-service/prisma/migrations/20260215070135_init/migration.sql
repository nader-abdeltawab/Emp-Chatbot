-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "service" TEXT NOT NULL,
    "userId" TEXT,
    "sessionId" TEXT,
    "metadata" JSONB,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "archived" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventAggregate" (
    "id" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "service" TEXT NOT NULL,
    "aggregationType" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "count" INTEGER NOT NULL,
    "metadata" JSONB,

    CONSTRAINT "EventAggregate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceHealth" (
    "id" TEXT NOT NULL,
    "service" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "lastCheck" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "ServiceHealth_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PerformanceMetric" (
    "id" TEXT NOT NULL,
    "service" TEXT NOT NULL,
    "metricType" TEXT NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PerformanceMetric_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Event_eventType_timestamp_idx" ON "Event"("eventType", "timestamp");

-- CreateIndex
CREATE INDEX "Event_service_timestamp_idx" ON "Event"("service", "timestamp");

-- CreateIndex
CREATE INDEX "Event_userId_timestamp_idx" ON "Event"("userId", "timestamp");

-- CreateIndex
CREATE INDEX "Event_archived_timestamp_idx" ON "Event"("archived", "timestamp");

-- CreateIndex
CREATE INDEX "EventAggregate_service_aggregationType_periodStart_idx" ON "EventAggregate"("service", "aggregationType", "periodStart");

-- CreateIndex
CREATE INDEX "EventAggregate_eventType_aggregationType_periodStart_idx" ON "EventAggregate"("eventType", "aggregationType", "periodStart");

-- CreateIndex
CREATE UNIQUE INDEX "EventAggregate_eventType_service_aggregationType_periodStar_key" ON "EventAggregate"("eventType", "service", "aggregationType", "periodStart");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceHealth_service_key" ON "ServiceHealth"("service");

-- CreateIndex
CREATE INDEX "ServiceHealth_service_lastCheck_idx" ON "ServiceHealth"("service", "lastCheck");

-- CreateIndex
CREATE INDEX "PerformanceMetric_service_metricType_timestamp_idx" ON "PerformanceMetric"("service", "metricType", "timestamp");
