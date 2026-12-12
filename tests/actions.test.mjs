import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { load } from "js-yaml";
import { fitnessActionSchema } from "../lib/services/ai/validators.ts";

const read = file => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const source = read("docs/openapi-spec.yaml");
const spec = load(source);
const guide = read("docs/gpt-system-prompt.md");
const prompt = guide.match(/\x60{3}markdown\n([\s\S]*?)\n\x60{3}/)?.[1];
const examples = {
  logSet: ["log-set", "log_set", { exercise: "Row", reps: 8, weight_kg: 20 }],
  logMeal: ["log-meal", "log_meal", { meal_type: "Lunch", foods: [
    { food_name: "Sample", calories: 100, protein_g: 5, carbs_g: 11, fat_g: 4 },
  ] }],
  logWeight: ["log-weight", "log_weight", { value: 72.5 }],
  manageSession: ["session", null, { action: "start_session", workout_type: "Pull" }],
  manageFoodCatalog: ["food-catalog", null, { action: "search_food_items", query: "Sample" }],
  queryContext: ["query", null, { action: "get_today_workout" }],
};

test("hosted files match the source and the GPT has six operations", () => {
  for (const file of ["public/docs/openapi-spec.yaml", "public/openapi-spec.yaml"]) {
    assert.equal(read(file), source, "Run npm run sync:openapi");
  }
  assert.equal(Object.keys(spec.paths).length, 6);
  assert.equal(spec.components.securitySchemes.BearerAuth.scheme, "bearer");
  assert.equal(new URL(spec.servers[0].url).protocol, "https:");
});

const documented = new Set();
for (const [operation, [slug, fixed, body]] of Object.entries(examples)) {
  const path = "/api/fitness/actions/" + slug;
  const endpoint = spec.paths[path].post;
  const ref = endpoint.requestBody.content["application/json"].schema.$ref;
  const schema = spec.components.schemas[ref.split("/").at(-1)];
  for (const action of fixed ? [fixed] : schema.properties.action.enum) documented.add(action);
  test(operation + " links the prompt, API contract, handler and validator", () => {
    assert.equal(endpoint.operationId, operation);
    assert.deepEqual(endpoint.security, [{ BearerAuth: [] }]);
    assert.ok(prompt.includes(operation));
    const handler = read("app" + path + "/route.ts");
    assert.ok(handler.includes(fixed ? 'handleActionRequest(request, "' + fixed + '")' : "handleActionRequest(request)"));
    for (const key of schema.required) assert.ok(key in body, key);
    fitnessActionSchema.parse(fixed ? { ...body, action: fixed } : body);
  });
}

test("documented actions match all validated actions", () => {
  const supported = new Set(fitnessActionSchema.options.map(s => s.shape.action.value));
  assert.deepEqual(documented, supported);
  assert.equal(supported.size, 27);
});

test("reject incomplete meals, unknown actions and invalid measurements", () => {
  for (const payload of [{ action: "log_meal", meal_type: "Lunch", foods: [] },
    { action: "unknown" }, { action: "log_weight", value: -1 }]) {
    assert.equal(fitnessActionSchema.safeParse(payload).success, false);
  }
});
