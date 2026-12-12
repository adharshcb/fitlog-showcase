import { readFile } from "node:fs/promises";
import path from "node:path";
import SettingsClient from "./SettingsClient";

export default async function SettingsPage() {
  const guide = await readFile(path.join(process.cwd(), "docs/gpt-system-prompt.md"), "utf8");
  const prompt = guide.match(/\x60{3}markdown\r?\n([\s\S]*?)\r?\n\x60{3}/)?.[1];
  if (!prompt) throw new Error("Fitlog GPT instructions are missing");
  return <SettingsClient prompt={prompt} />;
}
