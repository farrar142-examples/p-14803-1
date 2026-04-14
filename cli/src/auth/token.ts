import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";

export interface Credentials {
  accessToken: string;
  refreshToken: string;
  user: {
    id: number;
    nickname: string;
    email: string;
    profileImageUrl: string;
  };
}

const CREDENTIALS_DIR = path.join(os.homedir(), ".cli-login");
const CREDENTIALS_FILE = path.join(CREDENTIALS_DIR, "credentials.json");

export function saveCredentials(credentials: Credentials): void {
  fs.mkdirSync(CREDENTIALS_DIR, { recursive: true });
  fs.writeFileSync(CREDENTIALS_FILE, JSON.stringify(credentials, null, 2), "utf-8");
}

export function loadCredentials(): Credentials | null {
  if (!fs.existsSync(CREDENTIALS_FILE)) {
    return null;
  }
  const data = fs.readFileSync(CREDENTIALS_FILE, "utf-8");
  return JSON.parse(data) as Credentials;
}

export function deleteCredentials(): boolean {
  if (!fs.existsSync(CREDENTIALS_FILE)) {
    return false;
  }
  fs.unlinkSync(CREDENTIALS_FILE);
  return true;
}
