"use client";

const KAKAO_CLIENT_ID = process.env.NEXT_PUBLIC_KAKAO_CLIENT_ID;

function getRedirectUri() {
  if (typeof window === "undefined") return "";
  return `${window.location.origin}/auth/callback`;
}

export default function LoginPage() {
  const handleKakaoLogin = () => {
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
          <h1 className="text-3xl font-bold text-gray-900">로그인</h1>
          <p className="text-gray-500">카카오 계정으로 시작하세요</p>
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

        <p className="text-xs text-gray-400">
          계정이 없으면 자동으로 가입됩니다
        </p>
      </div>
    </main>
  );
}
