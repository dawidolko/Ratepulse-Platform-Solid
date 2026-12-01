/**
 * Reading and writing the JSON snapshots in data/.
 *
 * Series files are written with one point per line, so the daily commit is a
 * one-line diff per currency instead of a rewrite of a single huge line.
 * Smaller files are written as compact JSON with a trailing newline.
 */

import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { SeriesFile } from './series.ts';

export const DATA_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data');

export function dataPath(...parts: string[]): string {
  return join(DATA_DIR, ...parts);
}

export async function readJsonFile<T>(path: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(path, 'utf8')) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

async function listSeriesNames(dir: string): Promise<string[]> {
  try {
    return (await readdir(dataPath(dir))).filter((file) => /^[A-Z]{3}\.json$/.test(file));
  } catch {
    return [];
  }
}

export async function readSeriesDir(dir: string): Promise<Record<string, SeriesFile>> {
  const out: Record<string, SeriesFile> = {};
  for (const name of await listSeriesNames(dir)) {
    const file = await readJsonFile<SeriesFile>(dataPath(dir, name));
    if (file) {
      out[file.code] = file;
    }
  }
  return out;
}

export async function writeJsonFile(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(value)}\n`, 'utf8');
}

export function formatSeries(file: SeriesFile): string {
  const head = JSON.stringify({ ...file, points: [] }).replace(/\[\]\}$/, '');
  const lines = file.points.map((point) => JSON.stringify(point));
  return `${head}[\n${lines.join(',\n')}\n]}\n`;
}

export async function writeSeriesFile(path: string, file: SeriesFile): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, formatSeries(file), 'utf8');
}

export interface MetaSource {
  first: string;
  last: string;
  fetchedAt: string;
  reference?: string;
  currencies?: number;
}

export interface Meta {
  updatedAt: string;
  sources: Record<string, MetaSource>;
}

export async function updateMeta(entries: Record<string, MetaSource>): Promise<void> {
  const path = dataPath('meta.json');
  const meta = (await readJsonFile<Meta>(path)) ?? { updatedAt: '', sources: {} };
  meta.sources = { ...meta.sources, ...entries };
  meta.updatedAt = new Date().toISOString();
  await writeJsonFile(path, meta);
}
