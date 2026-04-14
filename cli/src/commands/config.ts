import { Command } from "commander";
import { getApiUrl, getConfigApiUrl, setApiUrl, resetConfig } from "../utils/config.js";

async function setUrl(url: string): Promise<void> {
  const chalk = (await import("chalk")).default;

  try {
    new URL(url);
  } catch {
    console.error(chalk.red("❌ 유효하지 않은 URL입니다."));
    process.exitCode = 1;
    return;
  }

  setApiUrl(url);
  console.log(chalk.green.bold("✅ API URL이 설정되었습니다."));
  console.log(chalk.white(`   ${url}`));
}

async function getUrl(): Promise<void> {
  const chalk = (await import("chalk")).default;

  const envUrl = process.env.CLI_LOGIN_API_URL;
  const configUrl = getConfigApiUrl();
  const effectiveUrl = getApiUrl();

  console.log(chalk.cyan.bold("🔗 API URL 설정\n"));
  console.log(chalk.white(`  현재 URL:    ${chalk.bold(effectiveUrl)}`));

  if (envUrl) {
    console.log(chalk.gray(`  (환경변수 CLI_LOGIN_API_URL 사용 중)`));
  } else if (configUrl) {
    console.log(chalk.gray(`  (config.json 설정 사용 중)`));
  } else {
    console.log(chalk.gray(`  (기본값 사용 중)`));
  }
}

async function reset(): Promise<void> {
  const chalk = (await import("chalk")).default;

  resetConfig();
  console.log(chalk.green("✅ 설정이 초기화되었습니다."));
  console.log(chalk.gray(`   기본 URL: ${getApiUrl()}`));
}

export function registerConfigCommand(program: Command): void {
  const config = program
    .command("config")
    .description("CLI 설정 관리");

  config
    .command("set-url")
    .description("백엔드 API URL 설정")
    .argument("<url>", "API URL (예: http://example.com:8080)")
    .action(setUrl);

  config
    .command("get-url")
    .description("현재 API URL 확인")
    .action(getUrl);

  config
    .command("reset")
    .description("설정 초기화 (기본값으로 되돌리기)")
    .action(reset);
}
