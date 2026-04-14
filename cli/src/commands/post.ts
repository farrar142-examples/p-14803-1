import { Command } from "commander";
import { authFetch, publicFetch } from "../utils/api.js";

interface Post {
  id: number;
  title: string;
  content: string;
  userId: number;
  createdAt: string;
  updatedAt: string | null;
}

async function listPosts(): Promise<void> {
  const chalk = (await import("chalk")).default;

  try {
    const res = await publicFetch("/api/posts");
    const posts = (await res.json()) as Post[];

    if (posts.length === 0) {
      console.log(chalk.yellow("게시글이 없습니다."));
      return;
    }

    console.log(chalk.cyan.bold(`📋 게시글 목록 (${posts.length}건)\n`));
    for (const post of posts) {
      const date = new Date(post.createdAt).toLocaleDateString("ko-KR");
      console.log(chalk.white(`  [${post.id}] ${chalk.bold(post.title)}`));
      console.log(chalk.gray(`       작성자 ID: ${post.userId} | ${date}`));
    }
  } catch (error) {
    console.error(chalk.red(`서버 연결 실패: ${(error as Error).message}`));
    process.exitCode = 1;
  }
}

async function getPost(id: string): Promise<void> {
  const chalk = (await import("chalk")).default;

  try {
    const res = await publicFetch(`/api/posts/${id}`);

    if (!res.ok) {
      console.error(chalk.red("❌ 게시글을 찾을 수 없습니다."));
      process.exitCode = 1;
      return;
    }

    const post = (await res.json()) as Post;
    console.log(chalk.cyan.bold(`\n📄 게시글 #${post.id}\n`));
    console.log(chalk.white.bold(`  제목: ${post.title}`));
    console.log(chalk.white(`  내용: ${post.content}`));
    console.log(chalk.gray(`  작성자 ID: ${post.userId}`));
    console.log(chalk.gray(`  작성일: ${new Date(post.createdAt).toLocaleString("ko-KR")}`));
    if (post.updatedAt) {
      console.log(chalk.gray(`  수정일: ${new Date(post.updatedAt).toLocaleString("ko-KR")}`));
    }
  } catch (error) {
    console.error(chalk.red(`서버 연결 실패: ${(error as Error).message}`));
    process.exitCode = 1;
  }
}

async function createPost(options: { title: string; content: string }): Promise<void> {
  const chalk = (await import("chalk")).default;

  if (!options.title || !options.content) {
    console.error(chalk.red("❌ --title과 --content는 필수입니다."));
    process.exitCode = 1;
    return;
  }

  try {
    const res = await authFetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: options.title, content: options.content }),
    });

    if (res.status === 401) {
      console.error(chalk.red("❌ 로그인이 필요합니다. cli-login login 명령어로 로그인해 주세요."));
      process.exitCode = 1;
      return;
    }

    if (!res.ok) {
      const data = await res.json() as { error?: string };
      console.error(chalk.red(`❌ 작성 실패: ${data.error || "알 수 없는 오류"}`));
      process.exitCode = 1;
      return;
    }

    const post = (await res.json()) as Post;
    console.log(chalk.green.bold("✅ 게시글이 작성되었습니다."));
    console.log(chalk.white(`   ID: ${post.id}`));
    console.log(chalk.white(`   제목: ${post.title}`));
  } catch (error) {
    if ((error as Error).message.includes("로그인이 필요합니다")) {
      console.error(chalk.red(`❌ ${(error as Error).message}`));
    } else {
      console.error(chalk.red(`서버 연결 실패: ${(error as Error).message}`));
    }
    process.exitCode = 1;
  }
}

async function updatePost(
  id: string,
  options: { title: string; content: string }
): Promise<void> {
  const chalk = (await import("chalk")).default;

  if (!options.title || !options.content) {
    console.error(chalk.red("❌ --title과 --content는 필수입니다."));
    process.exitCode = 1;
    return;
  }

  try {
    const res = await authFetch(`/api/posts/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: options.title, content: options.content }),
    });

    if (res.status === 401) {
      console.error(chalk.red("❌ 로그인이 필요합니다."));
      process.exitCode = 1;
      return;
    }

    if (res.status === 403) {
      console.error(chalk.red("❌ 본인이 작성한 글만 수정할 수 있습니다."));
      process.exitCode = 1;
      return;
    }

    if (res.status === 404) {
      console.error(chalk.red("❌ 게시글을 찾을 수 없습니다."));
      process.exitCode = 1;
      return;
    }

    if (!res.ok) {
      const data = await res.json() as { error?: string };
      console.error(chalk.red(`❌ 수정 실패: ${data.error || "알 수 없는 오류"}`));
      process.exitCode = 1;
      return;
    }

    const post = (await res.json()) as Post;
    console.log(chalk.green.bold("✅ 게시글이 수정되었습니다."));
    console.log(chalk.white(`   ID: ${post.id}`));
    console.log(chalk.white(`   제목: ${post.title}`));
  } catch (error) {
    if ((error as Error).message.includes("로그인이 필요합니다")) {
      console.error(chalk.red(`❌ ${(error as Error).message}`));
    } else {
      console.error(chalk.red(`서버 연결 실패: ${(error as Error).message}`));
    }
    process.exitCode = 1;
  }
}

async function deletePost(id: string): Promise<void> {
  const chalk = (await import("chalk")).default;

  try {
    const res = await authFetch(`/api/posts/${id}`, { method: "DELETE" });

    if (res.status === 401) {
      console.error(chalk.red("❌ 로그인이 필요합니다."));
      process.exitCode = 1;
      return;
    }

    if (res.status === 403) {
      console.error(chalk.red("❌ 본인이 작성한 글만 삭제할 수 있습니다."));
      process.exitCode = 1;
      return;
    }

    if (res.status === 404) {
      console.error(chalk.red("❌ 게시글을 찾을 수 없습니다."));
      process.exitCode = 1;
      return;
    }

    if (!res.ok) {
      console.error(chalk.red("❌ 삭제 실패"));
      process.exitCode = 1;
      return;
    }

    console.log(chalk.green.bold(`✅ 게시글 #${id}이(가) 삭제되었습니다.`));
  } catch (error) {
    if ((error as Error).message.includes("로그인이 필요합니다")) {
      console.error(chalk.red(`❌ ${(error as Error).message}`));
    } else {
      console.error(chalk.red(`서버 연결 실패: ${(error as Error).message}`));
    }
    process.exitCode = 1;
  }
}

export function registerPostCommand(program: Command): void {
  const post = program
    .command("post")
    .description("게시글 관리");

  post
    .command("list")
    .description("게시글 목록 조회")
    .action(listPosts);

  post
    .command("get")
    .description("게시글 조회")
    .argument("<id>", "게시글 ID")
    .action(getPost);

  post
    .command("create")
    .description("게시글 작성 (로그인 필요)")
    .requiredOption("-t, --title <title>", "제목")
    .requiredOption("-c, --content <content>", "내용")
    .action((_options, cmd) => createPost(cmd.opts()));

  post
    .command("update")
    .description("게시글 수정 (로그인 필요, 본인 글만)")
    .argument("<id>", "게시글 ID")
    .requiredOption("-t, --title <title>", "제목")
    .requiredOption("-c, --content <content>", "내용")
    .action((id, _options, cmd) => updatePost(id, cmd.opts()));

  post
    .command("delete")
    .description("게시글 삭제 (로그인 필요, 본인 글만)")
    .argument("<id>", "게시글 ID")
    .action(deletePost);
}
