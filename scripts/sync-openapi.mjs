import { readFileSync, writeFileSync } from "node:fs";

const source = "docs/openapi-spec.yaml";
let schema = readFileSync(source, "utf8");
if (process.argv[2]) {
  const site = new URL(process.argv[2]);
  if (site.protocol !== "https:" || site.href !== site.origin + "/") {
    throw new Error("Supply a bare HTTPS origin without credentials, paths or query parameters");
  }
  schema = schema.replace(/^  - url: .*$/m, "  - url: " + site.origin);
  writeFileSync(source, schema);
}
for (const file of ["public/openapi-spec.yaml", "public/docs/openapi-spec.yaml"]) {
  writeFileSync(file, schema);
}
