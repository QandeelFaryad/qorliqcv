"use client";


import Link from "next/link";
import HeaderLogo from "../HeaderLogo";



export default function LoginHeader() {




  return (
    <header
      className="
        relative z-40
        w-full
        border-b border-border
        bg-background
      "
    >
      <div
        className="
          relative
          mx-auto
          flex h-[72px]
          w-full max-w-[1440px]
          items-center
          justify-center

          px-4
          sm:px-8

          lg:h-[84px]
          lg:justify-start
          lg:px-12
          xl:px-16
        "
      >
        {/* ====================================
            MOBILE BACK BUTTON
        ==================================== */}

   

        {/* ====================================
            QORLIQ CV LOGO
        ==================================== */}
<HeaderLogo/>

        {/* ====================================
            DESKTOP BACK BUTTON
        ==================================== */}

        
    
      </div>
    </header>
  );
}