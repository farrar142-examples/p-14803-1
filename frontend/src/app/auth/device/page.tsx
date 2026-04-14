"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState, useEffect } from "react";

const KAKAO_CLIENT_ID = process.env.NEXT_PUBLIC_KAKAO_CLIENT_ID;
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

function getRedirectUri() {
  if (typeof window === "undefined") return "";
  return `${window.location.origin}/auth/callback`;
}

function DeviceLoginContent() {
  const searchParams = useSearchParams();
  const prefillCode = searchParams.get("code") || "";

  const [userCode, setUserCode] = useState(prefillCode);
  const [step, setStep] = useState<
    "input" | "confirm" | "authorizing" | "done" | "error"
  >("input");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (prefillCode) {
      setUserCode(prefillCode);
    }
  }, [prefillCode]);

  const tryAutoAuthorize = async (code: string): Promise<boolean> => {
    try {
      const stored = localStorage.getItem("auth");
      if (!stored) return false;
      let { accessToken, refreshToken } = JSON.parse(stored);
      if (!accessToken) return false;

      // 1차 시도: 기존 accessToken
      let res = await fetch(`${API_URL}/api/auth/device/authorize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userCode: code, accessToken }),
      });
      if (res.ok) return true;

      // accessToken 만료 시 refreshToken으로 갱신 후 재시도
      if (res.status === 401 && refreshToken) {
        const refreshRes = await fetch(`${API_URL}/api/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
        if (!refreshRes.ok) return false;

        const refreshData = await refreshRes.json();
        accessToken = refreshData.accessToken;

        // localStorage 업데이트
        const authData = JSON.parse(stored);
        authData.accessToken = accessToken;
        localStorage.setItem("auth", JSON.stringify(authData));

        // 갱신된 토큰으로 재시도
        res = await fetch(`${API_URL}/api/auth/device/authorize`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userCode: code, accessToken }),
        });
        return res.ok;
      }

      return false;
    } catch {
      return false;
    }
  };

  const handleValidate = async () => {
    const trimmed = userCode.trim().toUpperCase();
    if (!trimmed) return;

    try {
      const res = await fetch(`${API_URL}/api/auth/device/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userCode: trimmed }),
      });

      if (res.ok) {
        setStep("authorizing");
        const autoOk = await tryAutoAuthorize(trimmed);
        if (autoOk) {
          setStep("done");
        } else {
          setStep("confirm");
        }
      } else {
        const data = await res.json();
        setErrorMsg(data.error || "유효하지 않은 코드입니다");
        setStep("error");
      }
    } catch {
      setErrorMsg("서버 연결에 실패했습니다");
      setStep("error");
    }
  };

  const handleKakaoLogin = () => {
    const trimmed = userCode.trim().toUpperCase();
    sessionStorage.setItem("device_user_code", trimmed);

    const redirectUri = getRedirectUri();
    const kakaoAuthUrl =
      `https://kauth.kakao.com/oauth/authorize?response_type=code` +
      `&client_id=${KAKAO_CLIENT_ID}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}`;
    window.location.href = kakaoAuthUrl;
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8">
      <div className="max-w-sm w-full text-center space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-gray-900">기기 인증</h1>
          <p className="text-gray-500">
            터미널에 표시된 인증 코드를 입력해 주세요
          </p>
        </div>

        {step === "input" && (
          <div className="space-y-4">
            <input
              type="text"
              value={userCode}
              onChange={(e) => {
                let v = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
                if (v.length > 4) v = v.slice(0, 4) + "-" + v.slice(4, 8);
                setUserCode(v);
              }}
              placeholder="ABCD-1234"
              maxLength={9}
              className="w-full text-center text-2xl font-mono tracking-widest border-2 border-gray-300 rounded-xl py-3 px-4 focus:border-gray-800 focus:outline-none"
            />
            <button
              onClick={handleValidate}
              disabled={userCode.replace("-", "").length !== 8}
              className="w-full bg-gray-900 hover:bg-gray-800 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              확인
            </button>
          </div>
        )}

        {step === "authorizing" && (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <p className="text-blue-700 text-sm">인증 처리 중...</p>
            </div>
          </div>
        )}

        {step === "done" && (
          <div className="space-y-4">
            <div className="flex justify-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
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
            </div>
            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <p className="text-green-700 font-semibold">인증이 완료되었습니다</p>
              <p className="text-green-600 text-sm mt-1">
                터미널을 확인해 주세요. 이 창은 닫아도 됩니다.
              </p>
            </div>
          </div>
        )}

        {step === "confirm" && (
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <p className="text-green-700 text-sm">
                코드가 확인되었습니다. 카카오 로그인을 진행해 주세요.
              </p>
            </div>
            <button
              onClick={handleKakaoLogin}
              className="w-full flex items-center justify-center gap-2 bg-[#FEE500] hover:bg-[#FDD835] text-[#191919] font-semibold py-3 px-6 rounded-xl transition-colors cursor-pointer"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path
                  d="M10 3C5.58 3 2 5.79 2 9.2c0 2.17 1.45 4.08 3.63 5.17l-.93 3.42c-.08.29.25.52.5.35L9.1 15.6c.3.03.6.04.9.04 4.42 0 8-2.79 8-6.24S14.42 3 10 3z"
                  fill="#191919"
                />
              </svg>
              카카오 로그인
            </button>
          </div>
        )}

        {step === "error" && (
          <div className="space-y-4">
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <p className="text-red-600 text-sm">{errorMsg}</p>
            </div>
            <button
              onClick={() => {
                setStep("input");
                setErrorMsg("");
              }}
              className="text-sm text-gray-500 hover:text-gray-700 underline cursor-pointer"
            >
              다시 시도
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

export default function DeviceLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex items-center justify-center min-h-screen">
          <p className="text-gray-500">로딩 중...</p>
        </main>
      }
    >
      <DeviceLoginContent />
    </Suspense>
  );
}
