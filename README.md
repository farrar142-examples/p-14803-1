# CLI Web Login (Device Code Flow)

CLI에서 인증 코드를 발급받아 화면에 표시하고, 사용자가 아무 브라우저에서 코드를 입력하고 카카오 로그인을 완료하면,
CLI가 폴링으로 토큰을 수신하는 방식의 예제 프로젝트입니다.
`docker login`, `devcontainer` 등에서 사용하는 Device Code Flow와 동일합니다.
Docker 같은 격리된 환경에서도 동작합니다.

> **자동 승인**: 브라우저에 이미 웹 로그인 상태라면 코드 입력만으로 카카오 로그인 없이 즉시 인증됩니다.
> accessToken이 만료된 경우 refreshToken으로 자동 갱신 후 재시도합니다.

## 프로젝트 구조

```
cli-logins/
├── backend/    # Spring Boot 4.0.5 (Java 25, H2, JWT)
├── frontend/   # Next.js 15 (React 19, TypeScript, Tailwind CSS 4)
└── cli/        # TypeScript CLI (commander, chalk)
```

## 기술 스택

| 구분 | 기술 |
|------|------|
| Backend | Spring Boot 4.0.5, Java 25, Gradle 9.4, H2 (in-memory), Lombok, JJWT 0.12.6 |
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS 4 |
| CLI | TypeScript, Node.js, commander, chalk |
| 인증 | Kakao OAuth 2.0, JWT (Access 1시간 / Refresh 30일) |

## 인증 플로우

### 1. CLI 로그인 (Device Code Flow)

```
┌─────┐                ┌─────────┐                ┌──────────┐         ┌─────────┐
│ CLI │                │ Backend │                │ Frontend │         │  Kakao  │
└──┬──┘                └────┬────┘                └────┬─────┘         └────┬────┘
   │                        │                          │                    │
   │  1. POST /device/code  │                          │                    │
   │───────────────────────>│                          │                    │
   │  {deviceCode,userCode, │                          │                    │
   │   verificationUrl}     │                          │                    │
   │<───────────────────────│                          │                    │
   │                        │                          │                    │
   │  2. 터미널에 표시:                                  │                    │
   │  "URL: http://…/auth/device"                      │                    │
   │  "코드: ABCD-1234"                                │                    │
   │                        │                          │                    │
   │  3. 폴링 시작 (5초 간격)                            │                    │
   │  POST /device/token    │                          │                    │
   │───────────────────────>│                          │                    │
   │  {status: "pending"}   │                          │                    │
   │<───────────────────────│                          │                    │
   │                        │                          │                    │
   │                        │  4. 사용자: 브라우저에서    │                    │
   │                        │     /auth/device 접속     │                    │
   │                        │     코드 입력              │                    │
   │                        │                          │                    │
   │                        │  5. POST /device/validate │                    │
   │                        │<─────────────────────────│                    │
   │                        │  {valid: true}           │                    │
   │                        │─────────────────────────>│                    │
   │                        │                          │                    │
   │                        │  5a. 로그인 상태면 자동 승인                    │
   │                        │  POST /device/authorize   │                    │
   │                        │  {userCode, accessToken}  │                    │
   │                        │<─────────────────────────│                    │
   │                        │  {status: "verified"}    │                    │
   │                        │─────────────────────────>│  "인증 완료!"       │
   │                        │  → 6~7 생략, 8로 이동     │                    │
   │                        │                          │                    │
   │                        │  5b. 미로그인 시 카카오 OAuth                   │
   │                        │                          │  6. 카카오 OAuth    │
   │                        │                          │───────────────────>│
   │                        │                          │<───────────────────│
   │                        │                          │                    │
   │                        │  7. POST /device/verify  │                    │
   │                        │     {userCode,kakaoCode}  │                    │
   │                        │<─────────────────────────│                    │
   │                        │  → userId 연결 + verified │                    │
   │                        │─────────────────────────>│  "인증 완료!"       │
   │                        │                          │                    │
   │  8. 폴링 성공           │                          │                    │
   │  POST /device/token    │                          │                    │
   │───────────────────────>│                          │                    │
   │  {status: "complete",  │                          │                    │
   │   accessToken, …}      │                          │                    │
   │<───────────────────────│                          │                    │
   │                        │                          │                    │
   │  9. ~/.cli-login/credentials.json 저장             │                    │
   │  ✅ 로그인 성공!        │                          │                    │
```

### 2. 웹 로그인

브라우저에서 직접 로그인하는 플로우입니다.

```
┌──────────┐         ┌─────────┐         ┌─────────┐
│ Frontend │         │ Backend │         │  Kakao  │
└────┬─────┘         └────┬────┘         └────┬────┘
     │                    │                   │
     │  1. /auth/login 페이지                  │
     │     "카카오 로그인" 클릭                  │
     │                    │                   │
     │  2. 카카오 OAuth 리다이렉트              │
     │───────────────────────────────────────>│
     │                    │                   │
     │  3. /auth/callback?code=KAKAO_CODE     │
     │<───────────────────────────────────────│
     │                    │                   │
     │  4. POST /api/auth/kakao/login         │
     │     {code: KAKAO_CODE}                 │
     │───────────────────>│                   │
     │                    │  5. 카카오 토큰 교환 + 유저 조회
     │                    │──────────────────>│
     │                    │<──────────────────│
     │                    │                   │
     │  6. {accessToken, refreshToken, user}  │
     │<───────────────────│                   │
     │                    │                   │
     │  7. localStorage에 저장                 │
     │     /auth/success로 이동                │
```

## API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| POST | `/api/auth/device/code` | Device Code 발급 (deviceCode + userCode) |
| POST | `/api/auth/device/validate` | userCode 유효성 검증 |
| POST | `/api/auth/device/authorize` | 기존 JWT로 기기 인증 (카카오 로그인 생략) |
| POST | `/api/auth/device/verify` | userCode + 카카오 code → 기기 인증 완료 |
| POST | `/api/auth/device/token` | CLI 폴링: deviceCode → JWT (pending/complete/expired) |
| POST | `/api/auth/kakao/login` | 웹 로그인: 카카오 code → JWT |
| POST | `/api/auth/refresh` | 토큰 갱신: refreshToken → 새 accessToken |
| GET | `/api/user/me` | 사용자 정보 조회 (Bearer 토큰 필요) |

## 실행 방법

### 1. 카카오 개발자 설정

1. [Kakao Developers](https://developers.kakao.com)에서 앱 생성
2. **카카오 로그인** 활성화
3. **Redirect URI** 등록: `http://localhost:3000/auth/callback`
4. **REST API 키**와 **Client Secret** 복사

### 2. Backend

```bash
cd backend
cp .env.default .env
# .env 파일에 KAKAO_CLIENT_ID, KAKAO_CLIENT_SECRET, JWT_SECRET 설정

./gradlew bootRun
# http://localhost:8080 에서 실행
```

### 3. Frontend

```bash
cd frontend
# .env.local 파일에 NEXT_PUBLIC_KAKAO_CLIENT_ID 설정

npm install
npm run dev
# http://localhost:3000 에서 실행
```

### 4. CLI

```bash
cd cli
npm install
npm run build
npm link

# 사용
cli-login login     # 로그인
cli-login status    # 로그인 상태 확인
cli-login logout    # 로그아웃
```

## 토큰 저장 위치

| 구분 | 위치 |
|------|------|
| CLI | `~/.cli-login/credentials.json` |
| 웹 | 브라우저 `localStorage` (`auth` 키) |