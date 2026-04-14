import { saveCredentials } from "../auth/token.js";
import { API_URL } from "../utils/config.js";

interface DeviceCodeResponse {
  deviceCode: string;
  userCode: string;
  verificationUrl: string;
  expiresIn: number;
  interval: number;
}

interface PollResponse {
  status: "pending" | "complete" | "expired";
  accessToken?: string;
  refreshToken?: string;
  user?: { id: number; nickname: string; email: string; profileImageUrl: string };
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function loginCommand(): Promise<void> {
  const chalk = (await import("chalk")).default;

  console.log(chalk.cyan("🔑 CLI 로그인을 시작합니다...\n"));

  // 1. Device Code 발급
  const codeRes = await fetch(`${API_URL}/api/auth/device/code`, {
    method: "POST",
  });

  if (!codeRes.ok) {
    console.error(chalk.red("❌ 인증 코드 발급에 실패했습니다."));
    process.exitCode = 1;
    return;
  }

  const deviceData = await codeRes.json() as DeviceCodeResponse;

  // 2. 사용자에게 코드 표시
  console.log(chalk.white("아래 URL에 접속하여 인증 코드를 입력해 주세요.\n"));
  console.log(chalk.bold(`  URL:  ${deviceData.verificationUrl}`));
  console.log(chalk.bold.yellow(`  코드: ${deviceData.userCode}\n`));
  console.log(chalk.gray("인증 대기 중... (10분 내에 완료해 주세요)\n"));

  // 3. 폴링
  const intervalMs = deviceData.interval * 1000;
  const deadline = Date.now() + deviceData.expiresIn * 1000;

  while (Date.now() < deadline) {
    await wait(intervalMs);

    try {
      const pollRes = await fetch(`${API_URL}/api/auth/device/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceCode: deviceData.deviceCode }),
      });

      if (!pollRes.ok) {
        console.error(chalk.red("❌ 폴링 요청 실패"));
        process.exitCode = 1;
        return;
      }

      const pollData = await pollRes.json() as PollResponse;

      if (pollData.status === "complete" && pollData.accessToken && pollData.user) {
        saveCredentials({
          accessToken: pollData.accessToken,
          refreshToken: pollData.refreshToken!,
          user: pollData.user,
        });

        console.log(chalk.green.bold("✅ 로그인 성공!"));
        console.log(chalk.white(`   환영합니다, ${pollData.user.nickname || pollData.user.email}님!`));
        console.log(chalk.gray("   토큰이 ~/.cli-login/credentials.json에 저장되었습니다."));
        return;
      }

      if (pollData.status === "expired") {
        console.error(chalk.red("❌ 인증 코드가 만료되었습니다. 다시 시도해 주세요."));
        process.exitCode = 1;
        return;
      }

      // pending → 계속 대기
    } catch {
      // 네트워크 에러 → 다음 폴링에서 재시도
    }
  }

  console.error(chalk.red("❌ 인증 시간이 초과되었습니다. 다시 시도해 주세요."));
  process.exitCode = 1;
}
