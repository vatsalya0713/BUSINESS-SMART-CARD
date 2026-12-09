import { z } from "zod";

import { emailSchema, idSchema, paginationQuerySchema } from "./common.schema";

export const teamRoleSchema = z.enum(["owner", "admin", "manager", "editor", "viewer", "employee"]);
export const cardDispositionSchema = z.enum(["unpublish", "archive", "reassign"]);

export const inviteMemberSchema = z
  .object({
    email: emailSchema,
    name: z.string().trim().min(2).max(100).optional(),
    role: teamRoleSchema,
    department: z.string().trim().min(1, "Department is required").max(60),
  })
  .strict();

export const updateMemberSchema = z
  .object({
    role: teamRoleSchema.optional(),
    department: z.string().trim().min(1).max(60).optional(),
    cardStatus: z.enum(["active", "pending", "not_created", "disabled"]).optional(),
  })
  .strict();

export const offboardMemberSchema = z
  .object({
    cardDisposition: cardDispositionSchema,
    reassignToMemberId: idSchema.optional(),
    createPersonalCopyForDepartingUser: z.boolean().optional(),
    reason: z.string().trim().max(300).optional(),
  })
  .strict()
  .refine(
    (v) => v.cardDisposition !== "reassign" || Boolean(v.reassignToMemberId),
    { message: "Select a member to reassign organization cards to.", path: ["reassignToMemberId"] },
  );

export const departmentInputSchema = z
  .object({
    name: z.string().trim().min(2, "Department name is required").max(60),
  })
  .strict();

export const bulkImportMembersSchema = z
  .object({
    rows: z
      .array(
        z.object({
          email: emailSchema,
          name: z.string().trim().min(2).max(100),
          role: teamRoleSchema,
          department: z.string().trim().min(1).max(60),
        }),
      )
      .min(1, "Provide at least one member")
      .max(250),
  })
  .strict();

export const teamQuerySchema = paginationQuerySchema.extend({
  role: z.union([teamRoleSchema, z.literal("all")]).optional(),
  department: z.string().trim().max(60).optional(),
});
