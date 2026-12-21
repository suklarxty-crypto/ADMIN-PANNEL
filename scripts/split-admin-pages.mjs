import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const pages = [
  "orders",
  "logs",
  "audit-logs",
  "endpoints",
  "usage",
  "error-logs",
  "emails",
  "notifications",
  "subscriptions",
  "payments",
  "providers",
  "customers",
  "plans",
  "coupons",
];

function pascal(value) {
  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

for (const name of pages) {
  const pagePath = path.join(root, "src/app/admin", name, "page.tsx");
  const source = fs.readFileSync(pagePath, "utf8");

  const metadataMatch = source.match(
    /export const metadata: Metadata = \{ title: "([^"]+)" \};/,
  );
  if (!metadataMatch) throw new Error(`no metadata in ${name}`);
  const title = metadataMatch[1];

  let body = source
    .replace(/import type \{ Metadata \} from "next";\n/, "")
    .replace(/export const metadata: Metadata = \{ title: "[^"]+" \};\n/, "")
    .replace(/export default function Page\(\)/, `export function ${pascal(name)}Manager()`);

  const componentName = `${pascal(name)}Manager`;
  body = `"use client";\n\n${body}`;

  const componentPath = path.join(
    root,
    "src/components/admin",
    `${name}-manager.tsx`,
  );
  fs.writeFileSync(componentPath, body);

  const shell = `import type { Metadata } from "next";
import { ${componentName} } from "@/components/admin/${name}-manager";

export const metadata: Metadata = { title: "${title}" };

export default function Page() {
  return <${componentName} />;
}
`;
  fs.writeFileSync(pagePath, shell);
  console.log(`migrated ${name}`);
}
