/**
 * Hand-drawn pelican mascot, adapted from the "鹈鹕看盘" SVG illustration.
 * Pure inline SVG — no external image or font assets.
 */

export function PelicanMark() {
  return (
    <svg viewBox="0 0 48 48" aria-label="FinPilot 鹈鹕标志" role="img">
      <defs>
        <linearGradient id="fpMarkBg" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#4bbcff" />
          <stop offset="1" stopColor="#2147f7" />
        </linearGradient>
        <linearGradient id="fpMarkBeak" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#ffd57a" />
          <stop offset="1" stopColor="#e79635" />
        </linearGradient>
        <linearGradient id="fpMarkPouch" x1="0" y1="0" x2="0.2" y2="1">
          <stop stopColor="#ffc66d" />
          <stop offset="1" stopColor="#d97b2f" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="12" fill="url(#fpMarkBg)" />
      <g transform="translate(-59 -23) scale(0.175)">
        <path
          d="M371 212 C362 202 356 198 348 198 C356 206 360 213 362 220 C352 214 344 214 338 216 C348 223 356 227 364 229 Z"
          fill="#fffaf0"
        />
        <ellipse
          cx="402"
          cy="232"
          rx="39"
          ry="34"
          fill="#fffdf7"
          stroke="#d5cbb9"
          strokeWidth="3"
        />
        <path
          d="M426 247 Q500 252 578 260 C570 320 534 352 488 346 C450 326 427 278 426 247 Z"
          fill="url(#fpMarkPouch)"
          stroke="#b96828"
          strokeWidth="4"
        />
        <path
          d="M424 247 Q500 252 580 260"
          fill="none"
          stroke="#c97c2c"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M422 224 C468 220 538 232 590 246 C600 248 603 254 598 261 C595 265 590 264 588 260 C586 257 582 257 576 256 C522 249 466 244 422 243 Z"
          fill="url(#fpMarkBeak)"
          stroke="#c47b2a"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path
          d="M430 229 C482 229 544 239 588 250"
          fill="none"
          stroke="#fff0c7"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <ellipse cx="413" cy="219" rx="11" ry="10" fill="#fff" stroke="#b9b0a1" strokeWidth="3" />
        <circle cx="415" cy="219" r="5" fill="#152030" />
        <circle cx="417" cy="217" r="1.7" fill="#fff" />
      </g>
    </svg>
  );
}

export function PelicanMascot() {
  return (
    <svg
      className="pelican-art"
      viewBox="0 0 240 160"
      aria-label="鹈鹕在交易桌前看盘"
      role="img"
    >
      <defs>
        <linearGradient id="fpFeathers" x1="0.1" y1="0" x2="0.8" y2="1">
          <stop stopColor="#fffdf7" />
          <stop offset="0.55" stopColor="#f2ece0" />
          <stop offset="1" stopColor="#ddd3c3" />
        </linearGradient>
        <linearGradient id="fpFeathersDk" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#ded7ca" />
          <stop offset="1" stopColor="#b7ac9c" />
        </linearGradient>
        <linearGradient id="fpBeak" x1="0" y1="0" x2="0.2" y2="1">
          <stop stopColor="#ffd57a" />
          <stop offset="0.45" stopColor="#f2ad46" />
          <stop offset="1" stopColor="#d9852b" />
        </linearGradient>
        <linearGradient id="fpPouch" x1="0" y1="0" x2="0.25" y2="1">
          <stop stopColor="#ffc66d" />
          <stop offset="0.45" stopColor="#f29c41" />
          <stop offset="1" stopColor="#c96b2a" />
        </linearGradient>
        <linearGradient id="fpDesk" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#6b5040" />
          <stop offset="1" stopColor="#453228" />
        </linearGradient>
      </defs>

      {/* mini trading monitor */}
      <rect x="166" y="18" width="68" height="56" rx="6" fill="#1c293a" stroke="#3b4c63" strokeWidth="2" />
      <rect x="171" y="23" width="58" height="42" rx="3" fill="#0b1523" />
      <path d="M175 55 L184 50 L192 53 L201 42 L209 45 L218 34 L225 37" fill="none" stroke="#f2555f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M175 60 L184 57 L192 58 L201 53 L209 55 L218 47 L225 49" fill="none" stroke="#f3b24c" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M195 74 L205 74 L203 88 L197 88 Z" fill="#2b3a4d" />

      {/* desk surface */}
      <path d="M8 126 L236 126 L236 146 L8 146 Z" fill="url(#fpDesk)" />
      <path d="M8 126 L236 126" stroke="#8a6950" strokeWidth="1.5" />

      {/* pelican from the trading desk illustration */}
      <g transform="translate(18 -26) scale(0.28)">
        {/* tail */}
        <path
          d="M178 470 C140 462 112 474 92 492 C118 494 138 502 156 512 C138 514 122 524 112 536 C144 532 170 526 196 512 Z"
          fill="url(#fpFeathersDk)"
          stroke="#9b9183"
          strokeWidth="2.5"
        />
        {/* far wing */}
        <path
          d="M338 396 C368 424 416 482 486 528 C525 552 558 560 588 562 C576 574 552 576 532 570 C514 578 490 576 476 568 C414 544 358 504 326 458 Z"
          fill="url(#fpFeathersDk)"
          stroke="#9b9183"
          strokeWidth="2.5"
        />
        {/* body */}
        <path
          d="M186 416 C196 372 244 344 298 350 C346 356 384 392 394 446 C402 492 382 548 344 572 C296 590 226 582 192 548 C166 520 176 460 186 416 Z"
          fill="url(#fpFeathers)"
          stroke="#c9bfae"
          strokeWidth="3"
        />
        <g fill="none" stroke="#cfc5b5" strokeWidth="2.5" opacity=".8">
          <path d="M214 402 Q238 392 262 400" />
          <path d="M232 428 Q258 418 284 428" />
          <path d="M212 456 Q240 446 266 456" />
          <path d="M246 482 Q274 472 300 482" />
        </g>
        {/* neck */}
        <path
          d="M316 410 C314 350 322 288 362 248 C374 236 392 230 410 236 C426 242 428 260 414 271 C392 288 374 336 380 412 C362 418 334 418 316 410 Z"
          fill="#faf7f0"
          stroke="#c9bfae"
          strokeWidth="2.5"
        />
        {/* head + crest */}
        <path
          d="M371 212 C362 202 356 198 348 198 C356 206 360 213 362 220 C352 214 344 214 338 216 C348 223 356 227 364 229 Z"
          fill="#f4efe5"
          stroke="#c9bfae"
          strokeWidth="2"
        />
        <ellipse cx="402" cy="232" rx="39" ry="34" fill="url(#fpFeathers)" stroke="#c9bfae" strokeWidth="2.5" />
        {/* gular pouch */}
        <path
          d="M426 247 Q500 252 578 260 C570 320 534 352 488 346 C450 326 427 278 426 247 Z"
          fill="url(#fpPouch)"
          stroke="#b96828"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <g fill="none" stroke="#c46f2d" strokeOpacity=".35" strokeWidth="2.5">
          <path d="M452 250 Q456 300 464 348" />
          <path d="M482 252 Q488 302 496 352" />
          <path d="M512 254 Q520 302 528 350" />
        </g>
        <path d="M424 247 Q500 252 580 260" fill="none" stroke="#c97c2c" strokeWidth="6" strokeLinecap="round" />
        {/* long upper mandible */}
        <path
          d="M422 224 C468 220 538 232 590 246 C600 248 603 254 598 261 C595 265 590 264 588 260 C586 257 582 257 576 256 C522 249 466 244 422 243 Z"
          fill="url(#fpBeak)"
          stroke="#c47b2a"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M430 229 C482 229 544 239 588 250" fill="none" stroke="#ffe6ab" strokeOpacity=".75" strokeWidth="3.5" strokeLinecap="round" />
        {/* eye */}
        <ellipse cx="413" cy="219" rx="10.5" ry="9.5" fill="#f9fbff" stroke="#b9b0a1" strokeWidth="2.5" />
        <circle cx="416" cy="220" r="4.9" fill="#152030" />
        <circle cx="417.8" cy="218.2" r="1.6" fill="#fff" />
        {/* keyboard */}
        <path d="M474 554 L704 554 L722 598 L452 598 Z" fill="#1b2533" stroke="#3a4c63" strokeWidth="3" />
        <g fill="#2a384c" stroke="#3c4f68" strokeWidth="1">
          <path d="M484 560 H694 L698 570 H480 Z" />
          <path d="M478 574 H700 L705 584 H473 Z" />
        </g>
        {/* near wing resting on keys */}
        <path
          d="M292 396 C318 428 366 480 436 524 C478 550 522 566 560 572 C546 584 522 586 502 580 C482 590 456 587 444 576 C386 556 326 518 286 472 C268 450 272 414 292 396 Z"
          fill="url(#fpFeathers)"
          stroke="#c4baa9"
          strokeWidth="3"
        />
        <g fill="#f6f2ea" stroke="#c4baa9" strokeWidth="2">
          <path d="M474 544 C506 548 544 558 568 570 C550 578 526 576 502 568 Z" />
          <path d="M460 552 C490 560 526 570 550 580 C530 586 506 582 484 572 Z" />
          <path d="M444 556 C472 566 504 576 528 585 C506 590 484 584 462 574 Z" />
        </g>
        <g fill="none" stroke="#cfc5b5" strokeWidth="2.5" opacity=".9">
          <path d="M306 426 Q340 476 410 524" />
          <path d="M292 446 Q330 494 400 538" />
          <path d="M320 436 Q356 482 426 528" />
        </g>
      </g>
    </svg>
  );
}
