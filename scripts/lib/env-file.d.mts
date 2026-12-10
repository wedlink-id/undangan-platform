/**
 * Deklarasi tipe untuk `scripts/lib/env-file.mjs` agar bisa diimpor unit test
 * TypeScript. Implementasinya tetap JavaScript murni (CLI Node tanpa build).
 */
export interface EnvRecord {
  [key: string]: string | undefined;
}

export interface ResolvedEnvFile {
  file: string;
  label: string;
  args: string[];
}

export interface LoadedEnv extends ResolvedEnvFile {
  exists: boolean;
  env: EnvRecord;
}

export interface TargetSummary {
  envFile: string;
  appUrl: string | null;
  appHost: string | null;
  projectRef: string | null;
  projectName: string | null;
  databaseHost: string | null;
  isProduction: boolean;
}

/** Bentuk minimal yang bisa dicetak `formatTarget` tanpa membocorkan rahasia. */
export type ExplainableTarget = Partial<TargetSummary>;

export interface ConfirmOptions {
  log?: (message: string) => void;
  ask?: (prompt: string) => Promise<string>;
  isTTY?: boolean;
}

export const DEFAULT_ENV_FILE: string;

export function parseEnvText(text: string): Record<string, string>;
export function resolveEnvFile(
  argv?: string[],
  options?: { env?: EnvRecord; cwd?: string },
): ResolvedEnvFile;
export function loadEnv(options?: {
  argv?: string[];
  env?: EnvRecord;
  cwd?: string;
}): LoadedEnv;
export function supabaseProjectRef(env: EnvRecord): string | null;
export function databaseHost(env: EnvRecord): string | null;
export function isProductionTarget(env: EnvRecord, envFileLabel?: string): boolean;
export function describeTarget(env: EnvRecord, envFileLabel?: string): TargetSummary;
/**
 * Target yang cukup untuk ditampilkan / dikonfirmasi. Pemanggil boleh hanya
 * mengisi `isProduction` (mis. dari unit test) — sisa field opsional.
 */
export type ConfirmableTarget = Pick<TargetSummary, 'isProduction'> &
  Partial<TargetSummary>;

export function formatTarget(target: ExplainableTarget): string;
export function askLine(prompt: string): Promise<string>;
export function confirmProduction(
  target: ConfirmableTarget,
  options?: ConfirmOptions,
): Promise<boolean>;
export function assertSeedAllowed(kind: string, target: { isProduction: boolean }): void;
export function supabaseCli(
  args: string[],
  options?: { cwd?: string },
): { command: string; args: string[] };

export function prepareSeedWorkdir(options: {
  cwd?: string;
  kind: 'prod' | 'dev';
  sqlFile: string;
  migrationsDir?: string;
}): { workdir: string; supabaseDir: string; seedName: string };

export function removeSeedWorkdir(workdir: string): void;
