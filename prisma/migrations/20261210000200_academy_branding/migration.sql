ALTER TABLE "CampusSetting"
  ADD COLUMN "brandName" VARCHAR(64),
  ADD COLUMN "brandPrimary" VARCHAR(7),
  ADD COLUMN "brandAccent" VARCHAR(7),
  ADD COLUMN "brandLogo" BYTEA,
  ADD COLUMN "brandLogoKey" VARCHAR(64),
  ADD CONSTRAINT "campus_brand_colours_check" CHECK (
    ("brandPrimary" IS NULL OR "brandPrimary" ~ '^#[0-9A-Fa-f]{6}$') AND
    ("brandAccent" IS NULL OR "brandAccent" ~ '^#[0-9A-Fa-f]{6}$')
  ),
  ADD CONSTRAINT "campus_brand_logo_check" CHECK (
    ("brandLogo" IS NULL AND "brandLogoKey" IS NULL) OR
    ("brandLogo" IS NOT NULL AND octet_length("brandLogo") <= 1048576 AND
      "brandLogoKey" IS NOT NULL AND "brandLogoKey" ~ '^[0-9a-f]{64}$')
  );
