import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { loadEnvFile } from "node:process";
import { rateLimit } from "express-rate-limit";
import type { Express } from "express";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { AllExceptionsFilter } from "./common/all-exceptions.filter";
import { assertValidVenueTimeZone } from "./common/time.util";
import { createValidationPipe } from "./common/validation.pipe";

async function bootstrap(): Promise<void> {
  try {
    loadEnvFile();
  } catch (error: unknown) {
    if (
      typeof error !== "object" ||
      error === null ||
      !("code" in error) ||
      error.code !== "ENOENT"
    ) {
      throw error;
    }
  }

  assertValidVenueTimeZone();
  const app = await NestFactory.create(AppModule);
  const logger = new Logger("Bootstrap");

  app.setGlobalPrefix("api");
  app.enableShutdownHooks();
  app.use(helmet());

  if (process.env.TRUST_PROXY === "true") {
    const expressApp = app.getHttpAdapter().getInstance() as Express;
    expressApp.set("trust proxy", 1);
  }

  const allowedOrigins = (process.env.CLIENT_URL ?? "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.enableCors({ origin: allowedOrigins });

  const sensitiveEndpointLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "Too many attempts. Please try again later." },
  });
  app.use("/api/bookings/find", sensitiveEndpointLimiter);
  app.use(
    "/api/bookings",
    rateLimit({
      windowMs: 60 * 1000,
      limit: 60,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { message: "Too many requests. Please try again shortly." },
    }),
  );

  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());

  if (process.env.SWAGGER_ENABLED !== "false") {
    const config = new DocumentBuilder()
      .setTitle("Football Pitch Booking API")
      .setDescription("Availability, pricing and booking management endpoints.")
      .setVersion("1.0.0")
      .build();
    SwaggerModule.setup(
      "api/docs",
      app,
      SwaggerModule.createDocument(app, config),
    );
  }

  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535.");
  }

  await app.listen(port, "0.0.0.0");
  logger.log(`API is running at http://localhost:${port}/api`);
}

void bootstrap();
