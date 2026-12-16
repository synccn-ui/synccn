"use client";

import { SchemaForm, type FormSchemaField } from "@/registry/ui/schema-form";

const fields: FormSchemaField[] = [
  { name: "firstName", label: "First name", type: "text", required: true, colSpan: 1, group: "Profile", placeholder: "Ada" },
  { name: "lastName", label: "Last name", type: "text", required: true, colSpan: 1, group: "Profile", placeholder: "Lovelace" },
  {
    name: "email",
    label: "Work email",
    type: "email",
    required: true,
    group: "Profile",
    placeholder: "ada@acme.com",
    description: "Try taken@acme.com to see a server error.",
  },
  {
    name: "role",
    label: "Role",
    type: "select",
    required: true,
    colSpan: 1,
    group: "Profile",
    placeholder: "Choose a role",
    options: [
      { value: "eng", label: "Engineering" },
      { value: "design", label: "Design" },
      { value: "pm", label: "Product" },
      { value: "other", label: "Other" },
    ],
  },
  { name: "roleOther", label: "Describe your role", type: "text", required: true, colSpan: 1, group: "Profile", showIf: (v) => v.role === "other" },
  { name: "seats", label: "Seats", type: "number", min: 1, max: 500, required: true, colSpan: 1, group: "Workspace" },
  { name: "budget", label: "Monthly budget ($)", type: "slider", min: 0, max: 5000, step: 100, colSpan: 1, group: "Workspace" },
  {
    name: "slug",
    label: "Workspace URL",
    type: "text",
    required: true,
    group: "Workspace",
    pattern: "^[a-z0-9-]+$",
    patternMessage: "Use lowercase letters, numbers and dashes.",
    minLength: 3,
    maxLength: 32,
    description: "acme.example.app",
  },
  {
    name: "tools",
    label: "Integrations",
    type: "multiselect",
    group: "Workspace",
    placeholder: "Pick integrations",
    options: [
      { value: "github", label: "GitHub" },
      { value: "slack", label: "Slack" },
      { value: "linear", label: "Linear" },
      { value: "figma", label: "Figma" },
    ],
  },
  {
    name: "plan",
    label: "Billing",
    type: "radio",
    group: "Billing",
    options: [
      { value: "monthly", label: "Monthly", description: "$12 per seat" },
      { value: "yearly", label: "Yearly", description: "$10 per seat, billed annually" },
    ],
  },
  { name: "startDate", label: "Start date", type: "date", group: "Billing", colSpan: 1, showIf: (v) => v.plan === "yearly", required: true },
  { name: "notes", label: "Notes for the sales team", type: "textarea", maxLength: 280, group: "Billing" },
  { name: "updates", label: "Email me product updates", type: "switch", group: "Billing" },
  { name: "terms", label: "I agree to the terms of service", type: "checkbox", required: true, group: "Billing" },
];

export default function SchemaFormDemo() {
  return (
    <div className="w-full max-w-xl rounded-2xl border bg-card p-5 sm:p-6">
      <SchemaForm
        fields={fields}
        defaultValues={{ seats: 5, budget: 1200, plan: "monthly" }}
        submitLabel="Create workspace"
        onSubmit={(values) =>
          new Promise((resolve) =>
            setTimeout(() => resolve(values.email === "taken@acme.com" ? { email: "That email already has an account." } : undefined), 900)
          )
        }
      />
    </div>
  );
}
