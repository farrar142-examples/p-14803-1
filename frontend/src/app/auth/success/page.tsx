"use client";

import { useEffect, useState } from "react";

interface AuthUser {
  nickname: string;
  email: string;
  profileImageUrl: string;
}

export default function AuthSuccessPage() {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("auth");
    if (stored) {
      try {
        const data = JSON.parse(stored);
        setUser(data.user);
      } catch {
        // ignore
      }
    }
  }, []);

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8">
      <div className="max-w-sm w-full text-center space-y-6">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
          <svg
            className="w-8 h-8 text-green-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-gray-900">로그인 완료!</h1>
          {user && (
            <p className="text-gray-700 font-medium">
              환영합니다, {user.nickname || user.email}님!
            </p>
          )}
        </div>
        <a
          href="/"
          className="inline-block py-2 px-6 bg-gray-900 hover:bg-gray-800 text-white rounded-lg transition-colors text-sm"
        >
          홈으로 이동
        </a>
      </div>
    </main>
  );
}
