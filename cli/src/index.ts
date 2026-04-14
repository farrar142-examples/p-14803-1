#!/usr/bin/env node

import { Command } from "commander";
import { loginCommand } from "./commands/login.js";
import { statusCommand } from "./commands/status.js";
import { logoutCommand } from "./commands/logout.js";
import { registerPostCommand } from "./commands/post.js";
import { registerConfigCommand } from "./commands/config.js";

const program = new Command();

program
  .name("cli-login")
  .description("CLI login tool using Device Code Flow with Kakao OAuth")
  .version("1.0.0");

program
  .command("login")
  .description("카카오 계정으로 로그인")
  .action(loginCommand);

program
  .command("status")
  .description("로그인 상태 확인")
  .action(statusCommand);

program
  .command("logout")
  .description("로그아웃 (저장된 토큰 삭제)")
  .action(logoutCommand);

registerPostCommand(program);
registerConfigCommand(program);

program.parse();
