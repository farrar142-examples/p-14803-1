"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState, useRef, Suspense } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

function CallbackContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState("인증 처리 중...");
  const [error, setError] = useState(false);
  const [done, setDone] = useState(false);
  const processedRef = useRef(false);

  useEffect(() => {
    if (processedRef.current) return;

    const kakaoCode = searchParams.get("code");
    if (!kakaoCode) {
      setStatus("인증 코드가 없습니다.");
      setError(true);
      return;
    }

    processedRef.current = true;

    const deviceUserCode = sessionStorage.getItem("device_user_code");

    if (deviceUserCode) {
      handleDeviceVerify(kakaoCode, deviceUserCode);
    } else {
      handleWebLogin(kakaoCode);
    }
  }, [searchParams]);

  async function handleWebLogin(kakaoCode: string) {
    try {
      const res = await fetch(`${API_URL}/api/auth/kakao/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: kakaoCode }),
      });
      const data = await res.json();

      if (res.ok) {
        localStorage.setItem("auth", JSON.stringify(data));
        router.push("/auth/success");
      } else {
        setStatus(`로그인 실패: ${data.error}`);
        setError(true);
      }
    } catch (e) {
      setStatus(`서버 연결 실패: ${(e as Error).message}`);
      setError(true);
    }
  }

  async function handleDeviceVerify(kakaoCode: string, userCode: string) {
    try {
      setStatus("기기 인증 처리 중...");

      const res = await fetch(`${API_URL}/api/auth/device/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kakaoCode, userCode }),
      });

      sessionStorage.removeItem("device_user_code");

      if (res.ok) {
        setStatus("인증이 완료되었습니다! 터미널을 확인해 주세요.");
        setDone(true);
      } else {
        const data = await res.json();
        setStatus(`기기 인증 실패: ${data.error}`);
        setError(true);
      }
    } catch (e) {
      sessionStorage.removeItem("device_user_code");
      setStatus(`서버 연결 실패: ${(e as Error).message}`);
      setError(true);
    }
  }

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8">
      <div className="max-w-sm w-full text-center space-y-6">
        {done ? (
          <>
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
            <p className="text-green-700 font-semibold">{status}</p>
            <p className="text-sm text-gray-400">이 창은 닫아도 됩니다.</p>
          </>
        ) : error ? (
          <>
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
              <svg
                className="w-8 h-8 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
            <p className="text-red-600">{status}</p>
            <a
              href="/auth/login"
              className="inline-block text-sm text-gray-500 hover:text-gray-700 underline"
            >
              다시 로그인하기
            </a>
          </>
        ) : (
          <>
            <div className="w-12 h-12 border-4 border-gray-200 border-t-gray-800 rounded-full animate-spin mx-auto" />
            <p className="text-gray-500">{status}</p>
          </>
        )}
      </div>
    </main>
  );
}

export default function CallbackPage() {
  return (
    <Suspense
      fallback={
        <main className="flex items-center justify-center min-h-screen">
          <p className="text-gray-500">로딩 중...</p>
        </main>
      }
    >
      <CallbackContent />
    </Suspense>
  );
}
