import { loadCredentials, saveCredentials } from "../auth/token.js";
import { getApiUrl } from "./config.js";

export async function authFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const credentials = loadCredentials();
  if (!credentials) {
    throw new Error("로그인이 필요합니다. cli-login login 명령어로 로그인해 주세요.");
  }

  const apiUrl = getApiUrl();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {}),
    "Authorization": `Bearer ${credentials.accessToken}`,
  };

  let res = await fetch(`${apiUrl}${path}`, { ...options, headers });

  // accessToken 만료 시 refreshToken으로 갱신 후 재시도
  if (res.status === 401 && credentials.refreshToken) {
    const refreshRes = await fetch(`${apiUrl}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: credentials.refreshToken }),
    });

    if (refreshRes.ok) {
      const data = (await refreshRes.json()) as {
        accessToken: string;
        user: { id: number; nickname: string; email: string; profileImageUrl: string };
      };

      saveCredentials({
        ...credentials,
        accessToken: data.accessToken,
        user: data.user,
      });

      headers["Authorization"] = `Bearer ${data.accessToken}`;
      res = await fetch(`${apiUrl}${path}`, { ...options, headers });
    }
  }

  return res;
}

export async function publicFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const apiUrl = getApiUrl();
  return fetch(`${apiUrl}${path}`, options);
}
