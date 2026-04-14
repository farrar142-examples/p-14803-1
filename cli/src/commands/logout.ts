import { deleteCredentials } from "../auth/token.js";

export async function logoutCommand(): Promise<void> {
  const chalk = (await import("chalk")).default;

  const deleted = deleteCredentials();

  if (deleted) {
    console.log(chalk.green("✅ 로그아웃되었습니다."));
    console.log(chalk.gray("   ~/.cli-login/credentials.json이 삭제되었습니다."));
  } else {
    console.log(chalk.yellow("이미 로그아웃 상태입니다."));
  }
}
