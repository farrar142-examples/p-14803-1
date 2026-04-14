import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";

const CONFIG_DIR = path.join(os.homedir(), ".cli-login");
const CONFIG_FILE = path.join(CONFIG_DIR, "config.json");
const DEFAULT_API_URL = "http://localhost:8080";

interface CliConfig {
  apiUrl?: string;
}

function loadConfig(): CliConfig {
  if (!fs.existsSync(CONFIG_FILE)) {
    return {};
  }
  const data = fs.readFileSync(CONFIG_FILE, "utf-8");
  return JSON.parse(data) as CliConfig;
}

function saveConfig(config: CliConfig): void {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), "utf-8");
}

export function getApiUrl(): string {
  // 우선순위: 환경변수 > config.json > 기본값
  if (process.env.CLI_LOGIN_API_URL) {
    return process.env.CLI_LOGIN_API_URL;
  }
  const config = loadConfig();
  return config.apiUrl || DEFAULT_API_URL;
}

export function setApiUrl(url: string): void {
  const config = loadConfig();
  config.apiUrl = url;
  saveConfig(config);
}

export function getConfigApiUrl(): string | undefined {
  const config = loadConfig();
  return config.apiUrl;
}

export function resetConfig(): void {
  if (fs.existsSync(CONFIG_FILE)) {
    fs.unlinkSync(CONFIG_FILE);
  }
}

// 하위 호환: 기존 코드에서 API_URL을 직접 import하는 경우
export const API_URL = getApiUrl();
