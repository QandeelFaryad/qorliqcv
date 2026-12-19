import Image from "next/image";

import CVBuilderFooter from "@/components/CVBuilderFooter";
import LoginHeader from "@/components/login/LoginHeader";

export default function PasswordResetShell({
  title,
  description,
  children,
}) {
  return (
    <>
      <LoginHeader />

      <main className="min-h-[calc(100dvh-76px)] bg-background text-text-primary lg:min-h-[calc(100dvh-84px)]">
        <div className="mx-auto flex min-h-[inherit] w-full max-w-[1240px] items-center justify-center px-4 py-10 sm:px-8 sm:py-14 lg:px-12">
          <section
            aria-labelledby="password-reset-title"
            className="w-full max-w-[490px] rounded-[22px] border border-border bg-surface p-5 shadow-[0_16px_50px_rgba(10,25,55,0.06)] sm:p-8 lg:p-9"
          >
            <Image
              src="/QORLIQ_cv.svg"
              width={185}
              height={56}
              alt="QORLIQ CV"
              priority
              className="h-auto w-[158px] dark:hidden lg:w-[185px]"
            />
            <Image
              src="/QORLIQ_cv_dark.svg"
              width={185}
              height={56}
              alt="QORLIQ CV"
              priority
              className="hidden h-auto w-[158px] dark:block lg:w-[185px]"
            />

            <h1
              id="password-reset-title"
              className="mt-6 text-[27px] font-semibold leading-tight tracking-[-0.045em] text-text-primary sm:text-[31px]"
            >
              {title}
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-text-secondary sm:text-[14px]">
              {description}
            </p>

            {children}
          </section>
        </div>
      </main>

      <CVBuilderFooter />
    </>
  );
}
