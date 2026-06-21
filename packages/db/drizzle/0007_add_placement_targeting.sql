-- Client-side targeting rule for a placement. When null the block renders unconditionally
-- (equivalent to { type: "all" }). Evaluated in the browser by the storefront runtime.
ALTER TABLE "placements" ADD COLUMN IF NOT EXISTS "targeting" jsonb;
