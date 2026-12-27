import Image from "next/image";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="
        fixed
        inset-0
        z-[99999]
        flex
        h-dvh
        w-full
        flex-col
        items-center
        justify-center
        overflow-auto
        overscroll-contain
        bg-white
        px-5
        py-6
        font-sans
      "
    >
      <div
        className="
          flex
          w-full
          max-w-[460px]
          flex-col
          items-center
          justify-center
          gap-3
          text-center
          sm:gap-4
        "
      >
        {/* ANIMATED QORLIQ CV */}

        <div
          className="
            pointer-events-none
            flex
            w-full
            select-none
            items-center
            justify-center
          "
        >
          <Image
            src="/qorliq-loader.svg"
            alt=""
            width={440}
            height={330}
            loading="eager"
            unoptimized
            aria-hidden="true"
            className="
              h-auto
              w-[260px]
              max-w-full
              object-contain
              min-[375px]:w-[290px]
              sm:w-[320px]
              md:w-[340px]
              [@media(max-height:500px)]:w-[220px]
            "
          />
        </div>

        {/* LOADER TEXT */}

        <div
          className="
            flex
            flex-col
            items-center
            justify-center
            text-center
          "
        >
          <h2
            className="
              m-0
              text-[20px]
              font-semibold
              leading-[1.35]
              tracking-[-0.035em]
              text-[#090f4c]
              sm:text-[22px]
            "
          >
            Getting things ready
          </h2>

          <p
            className="
              mt-2
              text-[13px]
              font-normal
              leading-[1.6]
              text-[#738095]
              sm:text-[14px]
            "
          >
            Your next chapter starts here.
          </p>
        </div>
      </div>
    </div>
  );
}