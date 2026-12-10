import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC_ROOT = path.resolve(__dirname, "..", "..");

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__" || entry.name === "node_modules") continue;
      files.push(...walkFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

describe("Phase 2A architecture boundaries", () => {
  it("prevents UI components and pages from importing services/mock or hardcoded demo business constants", () => {
    const uiDirs = [
      path.join(SRC_ROOT, "app"),
      path.join(SRC_ROOT, "features"),
      path.join(SRC_ROOT, "components"),
    ];
    const files = uiDirs.flatMap(walkFiles);
    const violations: string[] = [];

    const forbiddenPatterns = [
      /from\s+["']@\/services\/mock/,
      /\bDEMO_USER\b/,
      /\bDEMO_USER_ID\b/,
      /\bDEMO_TEAM_ROLE\b/,
      /\bDEMO_SUPER_ADMIN\b/,
      /\bMOCK_CARDS\b/,
      /from\s+["']@\/mocks\/(?!marketing["'])/,
    ];

    for (const file of files) {
      const rel = path.relative(SRC_ROOT, file);
      if (rel.startsWith("features/templates/registry.ts")) continue;
      const content = fs.readFileSync(file, "utf8");
      for (const pattern of forbiddenPatterns) {
        if (pattern.test(content)) {
          violations.push(`${rel} matched ${pattern}`);
        }
      }
      if (!rel.startsWith("features/templates/registry.ts") && /\bTEMPLATE_REGISTRY\b/.test(content)) {
        violations.push(`${rel} imports TEMPLATE_REGISTRY directly`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("prevents client components and shared client service registry from importing server-only modules or SUPABASE_SECRET_KEY", () => {
    const allFiles = walkFiles(SRC_ROOT);
    const violations: string[] = [];

    for (const file of allFiles) {
      const rel = path.relative(SRC_ROOT, file);
      const content = fs.readFileSync(file, "utf8");
      const isClient = /^\s*["']use client["'];?/m.test(content);
      const isSharedClientEntry =
        rel === "services/index.ts" ||
        rel === "services/providers/supabase-browser-provider.ts" ||
        rel === "lib/supabase/client.ts" ||
        rel === "lib/supabase/env.ts";

      if (
        (isClient || isSharedClientEntry) &&
        /@\/lib\/server-only|@\/lib\/supabase\/(server|admin|server-env)|@\/services\/server|import\s+["']server-only["']|SUPABASE_SECRET_KEY/.test(
          content,
        )
      ) {
        violations.push(rel);
      }
    }

    expect(violations).toEqual([]);
  });

  it("ensures service contracts have no @/mocks dependencies", () => {
    const contractFiles = walkFiles(path.join(SRC_ROOT, "services", "contracts"));
    const violations: string[] = [];

    for (const file of contractFiles) {
      const content = fs.readFileSync(file, "utf8");
      if (/@\/mocks/.test(content)) {
        violations.push(path.relative(SRC_ROOT, file));
      }
    }

    expect(violations).toEqual([]);
  });

  it("prevents Supabase providers and server adapters from falling back to mock services", () => {
    const supabaseTargets = [
      path.join(SRC_ROOT, "services", "providers", "supabase-browser-provider.ts"),
      path.join(SRC_ROOT, "services", "providers", "supabase-deferred-services.ts"),
      path.join(SRC_ROOT, "services", "providers", "template-registry-service.ts"),
      ...walkFiles(path.join(SRC_ROOT, "services", "server")).filter(
        (f) => f.endsWith(".supabase.ts"),
      ),
    ];

    const violations: string[] = [];
    for (const file of supabaseTargets) {
      const content = fs.readFileSync(file, "utf8");
      if (
        /from\s+["']@\/services\/mock/.test(content) ||
        /\bmockServicesBundle\b/.test(content) ||
        /\bmockAdminService\b/.test(content) ||
        /\bmockCardService\b/.test(content)
      ) {
        violations.push(path.relative(SRC_ROOT, file));
      }
    }

    expect(violations).toEqual([]);
  });
});
