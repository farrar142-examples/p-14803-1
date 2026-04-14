import { loadCredentials } from "../auth/token.js";
import { API_URL } from "../utils/config.js";

export async function statusCommand(): Promise<void> {
  const chalk = (await import("chalk")).default;

  const credentials = loadCredentials();

  if (!credentials) {
    console.log(chalk.yellow("로그인되어 있지 않습니다."));
    console.log(chalk.gray("  cli-login login 명령어로 로그인해 주세요."));
    return;
  }

  console.log(chalk.cyan("🔍 로그인 상태를 확인합니다...\n"));

  try {
    const response = await fetch(`${API_URL}/api/user/me`, {
      headers: { Authorization: `Bearer ${credentials.accessToken}` },
    });

    if (response.ok) {
      const user = await response.json() as {
        id: number;
        nickname: string;
        email: string;
        kakaoId: number;
        createdAt: string;
      };

      console.log(chalk.green.bold("✅ 로그인됨"));
      console.log(chalk.white(`   닉네임:    ${user.nickname || "-"}`));
      console.log(chalk.white(`   이메일:    ${user.email || "-"}`));
      console.log(chalk.white(`   카카오 ID: ${user.kakaoId}`));
      console.log(chalk.gray(`   가입일:    ${user.createdAt}`));
      return;
    }

    // Access token expired, try refresh
    if (response.status === 401 && credentials.refreshToken) {
      console.log(chalk.gray("토큰이 만료되었습니다. 갱신을 시도합니다..."));

      const refreshResponse = await fetch(`${API_URL}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: credentials.refreshToken }),
      });

      if (refreshResponse.ok) {
        const data = await refreshResponse.json() as {
          accessToken: string;
          user: { id: number; nickname: string; email: string; profileImageUrl: string };
        };

        const { saveCredentials } = await import("../auth/token.js");
        saveCredentials({
          ...credentials,
          accessToken: data.accessToken,
          user: data.user,
        });

        console.log(chalk.green("✓ 토큰이 갱신되었습니다.\n"));
        console.log(chalk.green.bold("✅ 로그인됨"));
        console.log(chalk.white(`   닉네임: ${data.user.nickname || "-"}`));
        console.log(chalk.white(`   이메일: ${data.user.email || "-"}`));
        return;
      }
    }

    console.log(chalk.red("세션이 만료되었습니다. 다시 로그인해 주세요."));
    console.log(chalk.gray("  cli-login login"));
  } catch (error) {
    console.error(chalk.red(`서버 연결 실패: ${(error as Error).message}`));
    console.log(chalk.gray("\n저장된 사용자 정보:"));
    console.log(chalk.white(`   닉네임: ${credentials.user.nickname || "-"}`));
    console.log(chalk.white(`   이메일: ${credentials.user.email || "-"}`));
    console.log(chalk.yellow("   (오프라인 — 서버에 연결할 수 없습니다)"));
  }
}
