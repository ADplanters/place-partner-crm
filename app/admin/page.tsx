"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
// 파일 위치에 맞춘 Firebase 상대 경로 유지
import { auth, db } from "../../firebase";
import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from "firebase/firestore";

// 슈퍼 관리자 영구 등록 이메일 목록
const ADMIN_EMAILS = [
  "adp@adplanters.com",
  "hhjhhj422@gmail.com",
  "hhjhhj422@gamil.com", // 오타 입력 방지용 포함
];

const ADPLANTERS_LOGO_URL =
  "https://rawcdn.githack.com/ADplanters/public/636af685a6d14d8a101a67aa27c51081bc6bf693/image_to_pdf/%EC%95%A0%EB%93%9C%ED%94%8C%EB%9E%9C%ED%84%B0%EC%8A%A4-%EB%A1%9C%EA%B3%A0_PNG.png?raw=true";

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      if (!user.email) {
        alert("이메일 정보가 없는 계정입니다.");
        return;
      }

      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      const isAdminEmail = ADMIN_EMAILS.includes(user.email);

      if (!userSnap.exists()) {
        const initialRole = isAdminEmail ? "admin" : "pending";
        await setDoc(userRef, {
          uid: user.uid,
          name: user.displayName || "이름 없음",
          email: user.email,
          role: initialRole,
          team: isAdminEmail ? "본사/관리자" : "미배정",
          createdAt: serverTimestamp(),
        });

        if (initialRole === "pending") {
          setIsPending(true);
        } else {
          // 로그인 성공 시 접수된 DB 관리 페이지(/leads)로 자동 이동
          router.push("/leads");
        }
      } else {
        const userData = userSnap.data();

        if (isAdminEmail && userData.role === "pending") {
          await updateDoc(userRef, { role: "admin", team: "본사/관리자" });
          router.push("/leads");
          return;
        }

        if (userData.role === "pending") {
          setIsPending(true);
        } else {
          router.push("/leads");
        }
      }
    } catch (error: any) {
      console.error("로그인 에러:", error);
      if (
        error.code !== "auth/popup-closed-by-user" &&
        error.code !== "auth/cancelled-popup-request"
      ) {
        alert("로그인 중 오류가 발생했습니다.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setIsPending(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-orange-50/50 via-white to-orange-50/30">
      <div className="flex w-full max-w-lg flex-col items-center px-4">
        {/* 상단 애드플랜터스 로고 & 타이틀 */}
        <div className="mb-8 flex flex-col items-center text-center">
          <img
            src={ADPLANTERS_LOGO_URL}
            alt="ADplanters Logo"
            className="mb-4 w-64 sm:w-72 h-auto object-contain drop-shadow-sm"
          />
          <span className="inline-flex items-center rounded-full bg-[#F37022]/10 px-3.5 py-1 text-xs font-extrabold tracking-wide text-[#F37022]">
            계약 및 영업 관리 시스템
          </span>
        </div>

        {/* 로그인 박스 (#F37022 톤 글로우 & 상단 포인트 라인) */}
        <div className="relative w-full overflow-hidden rounded-3xl border border-[#F37022]/15 bg-white p-10 shadow-[0_12px_40px_-12px_rgba(243,112,34,0.18)]">
          <div className="absolute top-0 left-0 h-1.5 w-full bg-gradient-to-r from-[#F37022] via-orange-400 to-[#F37022]" />

          {isPending ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F37022]/10 text-[#F37022] font-black text-xl">
                !
              </div>
              <h2 className="mb-3 text-xl font-bold text-gray-900">
                가입 승인 대기 중입니다
              </h2>
              <p className="mb-8 text-sm text-gray-500 leading-relaxed">
                관리자가 계정을 승인해야 시스템에 접속할 수 있습니다.
                <br />
                담당자에게 승인을 요청해 주세요.
              </p>
              <button
                onClick={handleLogout}
                className="w-full rounded-2xl border border-[#F37022]/30 bg-[#F37022]/5 py-4 text-base font-bold text-[#F37022] transition-all duration-300 hover:bg-[#F37022] hover:text-white hover:shadow-[0_8px_20px_-6px_rgba(243,112,34,0.45)] cursor-pointer"
              >
                다른 계정으로 로그인
              </button>
            </div>
          ) : (
            <div className="text-center">
              <p className="mb-8 text-sm font-semibold text-gray-500">
                서비스를 이용하려면 로그인이 필요합니다.
              </p>
              <button
                onClick={handleGoogleLogin}
                disabled={isLoading}
                className="flex w-full items-center justify-center gap-3 rounded-2xl border border-gray-200 bg-white py-4 text-base font-bold text-gray-800 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F37022] hover:bg-orange-50/40 hover:text-[#F37022] hover:shadow-[0_10px_24px_-8px_rgba(243,112,34,0.3)] disabled:opacity-50 cursor-pointer"
              >
                <img
                  src="https://www.svgrepo.com/show/475656/google-color.svg"
                  alt="Google"
                  className="h-5 w-5"
                />
                {isLoading ? "로그인 중..." : "Google 계정으로 로그인"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}