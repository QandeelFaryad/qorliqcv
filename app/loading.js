const rotateLogo = true;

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
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 440 330"
            width="440"
            height="330"
            aria-hidden="true"
            focusable="false"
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
          >
            {/* ANIMATION STYLES */}

            <style>{`
              .qorliq-spin {
                animation: qorliqSpin 2.4s linear infinite;
                transform-origin: 175.5px 86.5px;
              }

              @keyframes qorliqSpin {
                to {
                  transform: rotate(360deg);
                }
              }

              .qcv-cv-line {
                stroke-dasharray: 140;
                stroke-dashoffset: 0;
                animation: qcvWriteLine 4.8s ease-in-out infinite;
              }

              .qcv-line2 {
                animation-delay: 0.18s;
              }

              .qcv-line3 {
                animation-delay: 0.36s;
              }

              .qcv-line4 {
                animation-delay: 0.54s;
              }

              .qcv-line5 {
                animation-delay: 0.72s;
              }

              .qcv-line6 {
                animation-delay: 0.9s;
              }

              .qcv-spark {
                animation: qcvSpark 4.8s ease-in-out infinite;
                transform-origin: 330px 229px;
              }

              .qcv-float {
                animation: qcvFloat 4.8s ease-in-out infinite;
              }

              @keyframes qcvWriteLine {
                0%, 8% {
                  stroke-dashoffset: 140;
                  opacity: 0.3;
                }

                38%, 80% {
                  stroke-dashoffset: 0;
                  opacity: 1;
                }

                96%, 100% {
                  stroke-dashoffset: 0;
                  opacity: 0;
                }
              }

              @keyframes qcvSpark {
                0%, 100% {
                  transform: scale(0.93);
                  opacity: 0.7;
                }

                50% {
                  transform: scale(1.05);
                  opacity: 1;
                }
              }

              @keyframes qcvFloat {
                0%, 100% {
                  transform: translateY(0);
                }

                50% {
                  transform: translateY(-5px);
                }
              }

              @media (prefers-reduced-motion: reduce) {
                .qorliq-spin,
                .qcv-cv-line,
                .qcv-spark,
                .qcv-float {
                  animation: none;
                  opacity: 1;
                  stroke-dashoffset: 0;
                }
              }
            `}</style>

            {/* BACKGROUND CIRCLE */}

            <circle
              cx="220"
              cy="165"
              r="126"
              fill="#f0fbfa"
            />

            {/* DOTTED OUTER CIRCLE */}

            <circle
              cx="220"
              cy="165"
              r="145"
              fill="none"
              stroke="#e9f3f3"
              strokeWidth="1"
              strokeDasharray="2 9"
            />

            {/* BOTTOM SHADOW */}

            <ellipse
              cx="226"
              cy="303"
              rx="80"
              ry="7"
              fill="#090f4c"
              opacity="0.035"
            />

            {/* BACK CV DOCUMENT */}

            <rect
              x="137"
              y="49"
              width="176"
              height="239"
              rx="13"
              transform="rotate(8 225 169)"
              fill="#e1f3f1"
              stroke="#cee7e5"
            />

            {/* FRONT DOCUMENT SHADOW */}

            <rect
              x="125"
              y="39"
              width="184"
              height="247"
              rx="14"
              fill="#090f4c"
              opacity="0.035"
            />

            {/* MAIN CV DOCUMENT */}

            <rect
              x="123"
              y="34"
              width="184"
              height="247"
              rx="14"
              fill="#ffffff"
              stroke="#dfe7ed"
            />

            {/* DOCUMENT TOP HEADER */}

            <path
              d="M139 34 H291 Q307 34 307 50 V52 H123 V50 Q123 34 139 34"
              fill="#090f4c"
            />

            {/* ORIGINAL QORLIQ LOGO */}

            <g className={rotateLogo ? "qorliq-spin" : undefined}>
              <svg
                x="153"
                y="64"
                width="45"
                height="45"
                viewBox="0 0 64 64"
              >
                <path
                  fill="#19D9D5"
                  d="
                    M54.01,30.88
                    C65.05,0.47,40.66-7.85,23.46,16.74
                    l1.32,4.71
                    C43.98,2.43,44,33.8,30.79,42.84
                    l3.6,12.84
                    l15.72,5.98
                    l-4.46-15.91
                    C49.18,41.4,51.99,36.41,54.01,30.88z
                  "
                />

                <path
                  fill="#090F4C"
                  d="
                    M27.96,34.02
                    c-16.13,15.91-14.54-9.68-4.88-17.37
                    l-1.19-4.22
                    c-8.02,7.8-14.27,19.78-14.67,31.09
                    C7.06,62.08,24.14,52.4,30.37,42.6
                    C29.69,40.16,28.38,35.51,27.96,34.02z
                  "
                />
              </svg>
            </g>

            {/* PROFILE NAME */}

            <rect
              x="211"
              y="72"
              width="69"
              height="7"
              rx="3.5"
              fill="#090f4c"
            />

            {/* PROFILE DESIGNATION */}

            <rect
              x="211"
              y="87"
              width="47"
              height="4"
              rx="2"
              fill="#a7b5c5"
            />

            {/* DIVIDER */}

            <path
              d="M150 120 H280"
              stroke="#e9eef3"
            />

            {/* ANIMATED CV CONTENT */}

            <g fill="none" strokeLinecap="round">
              {/* FIRST SECTION HEADING */}

              <path
                d="M152 140 H193"
                stroke="#12b5b5"
                strokeWidth="5"
              />

              {/* FIRST ANIMATED LINE */}

              <path
                className="qcv-cv-line"
                d="M152 154 H278"
                stroke="#bdc9d5"
                strokeWidth="4"
              />

              {/* SECOND ANIMATED LINE */}

              <path
                className="qcv-cv-line qcv-line2"
                d="M152 165 H256"
                stroke="#d8e1e9"
                strokeWidth="4"
              />

              {/* SECOND SECTION HEADING */}

              <path
                d="M152 188 H201"
                stroke="#12b5b5"
                strokeWidth="5"
              />

              {/* THIRD ANIMATED LINE */}

              <path
                className="qcv-cv-line qcv-line3"
                d="M152 202 H278"
                stroke="#bdc9d5"
                strokeWidth="4"
              />

              {/* FOURTH ANIMATED LINE */}

              <path
                className="qcv-cv-line qcv-line4"
                d="M152 213 H264"
                stroke="#d8e1e9"
                strokeWidth="4"
              />

              {/* FIRST SKILL BAR */}

              <path
                className="qcv-cv-line qcv-line5"
                d="M152 238 H204"
                stroke="#c5e9e8"
                strokeWidth="8"
              />

              {/* SECOND SKILL BAR */}

              <path
                className="qcv-cv-line qcv-line6"
                d="M219 238 H276"
                stroke="#e0e5f4"
                strokeWidth="8"
              />
            </g>

            {/* FLOATING SUCCESS CHECKMARK */}

            <g className="qcv-float">
              <rect
                x="75"
                y="175"
                width="54"
                height="54"
                rx="16"
                fill="#ffffff"
                stroke="#deebef"
              />

              <path
                d="M90 201 L98 209 L115 191"
                fill="none"
                stroke="#0b9b9d"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* ANIMATED AI SPARKLE */}

            <g className="qcv-spark">
              <circle
                cx="330"
                cy="229"
                r="27"
                fill="#090f4c"
              />

              <path
                d="
                  M330 211
                  Q332 226 345 229
                  Q332 231 330 247
                  Q328 232 315 229
                  Q328 226 330 211
                "
                fill="#19d9d5"
              />

              <path
                d="M348 205 V215 M343 210 H353"
                stroke="#19d9d5"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>

            {/* FLOATING DECORATIVE DOT */}

            <circle
              className="qcv-float"
              cx="332"
              cy="100"
              r="5"
              fill="#19d9d5"
            />

            {/* SMALL DECORATIVE DOT */}

            <circle
              cx="85"
              cy="126"
              r="3"
              fill="#a8b8d0"
            />
          </svg>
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