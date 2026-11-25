import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const DIR = path.join(process.cwd(), 'data');

export async function saveJson(name: string, data: unknown) {
  await mkdir(DIR, { recursive: true });
  await writeFile(path.join(DIR, name), JSON.stringify(data, null, 2));
}
export async function loadJson<T>(name: string): Promise<T | null> {
  try { return JSON.parse(await readFile(path.join(DIR, name), 'utf8')) as T; } catch { return null; }
}
