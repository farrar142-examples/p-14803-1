"use client";

import { useEffect, useState } from "react";

interface AuthData {
  accessToken: string;
  refreshToken: string;
  user: {
    id: number;
    nickname: string;
    email: string;
    profileImageUrl: string;
  };
}

export default function Home() {
  const [auth, setAuth] = useState<AuthData | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("auth");
    if (stored) {
      try {
        setAuth(JSON.parse(stored));
      } catch {
        localStorage.removeItem("auth");
      }
    }
    setLoaded(true);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("auth");
    setAuth(null);
  };

  if (!loaded) return null;

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8">
      <div className="max-w-md w-full text-center space-y-6">
        <h1 className="text-4xl font-bold text-gray-900">CLI Login</h1>
        <p className="text-gray-600 text-lg">
          Localhost Redirect 방식의 CLI 로그인 데모
        </p>

        {auth ? (
          <div className="bg-white rounded-xl shadow-md p-6 space-y-4">
            <div className="flex items-center justify-center gap-3">
              {auth.user.profileImageUrl && (
                <img
                  src={auth.user.profileImageUrl}
                  alt="프로필"
                  className="w-12 h-12 rounded-full"
                />
              )}
              <div className="text-left">
                <p className="font-semibold text-gray-900">
                  {auth.user.nickname || "사용자"}
                </p>
                {auth.user.email && (
                  <p className="text-sm text-gray-500">{auth.user.email}</p>
                )}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full py-2 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors text-sm cursor-pointer"
            >
              로그아웃
            </button>
          </div>
        ) : (
          <a
            href="/auth/login"
            className="inline-flex items-center justify-center gap-2 bg-[#FEE500] hover:bg-[#FDD835] text-[#191919] font-semibold py-3 px-8 rounded-xl transition-colors"
          >
            카카오로 로그인 / 회원가입
          </a>
        )}

        <div className="bg-white rounded-xl shadow-md p-6 space-y-4 text-left">
          <h2 className="text-xl font-semibold text-gray-800">CLI 사용법</h2>
          <div className="space-y-2 text-sm text-gray-600">
            <p>
              <code className="bg-gray-100 px-2 py-1 rounded">
                cli-login login
              </code>{" "}
              — 카카오 계정으로 로그인
            </p>
            <p>
              <code className="bg-gray-100 px-2 py-1 rounded">
                cli-login status
              </code>{" "}
              — 로그인 상태 확인
            </p>
            <p>
              <code className="bg-gray-100 px-2 py-1 rounded">
                cli-login logout
              </code>{" "}
              — 로그아웃
            </p>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6 space-y-3 text-left">
          <h2 className="text-xl font-semibold text-gray-800">플로우</h2>
          <ol className="list-decimal list-inside text-sm text-gray-600 space-y-1">
            <li>CLI가 임시 로컬 서버 시작</li>
            <li>브라우저에서 카카오 로그인</li>
            <li>Backend가 인증 처리</li>
            <li>CLI 로컬 서버로 토큰 전달</li>
            <li>CLI에서 토큰 저장 완료</li>
          </ol>
        </div>
      </div>
    </main>
  );
}
