const CAT_SVG = `<svg class="catsvg" viewBox="0 0 230 190" aria-hidden="true">
<defs>
<radialGradient id="momo-fur" cx=".42" cy=".28" r=".8"><stop offset="0" stop-color="#ffc47c"/><stop offset=".55" stop-color="#f7a352"/><stop offset="1" stop-color="#e88a3a"/></radialGradient>
<radialGradient id="momo-face" cx=".45" cy=".3" r=".75"><stop offset="0" stop-color="#ffc985"/><stop offset=".6" stop-color="#f8a655"/><stop offset="1" stop-color="#ec9141"/></radialGradient>
<linearGradient id="momo-leg" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="#f7a352" stop-opacity="0"/><stop offset=".4" stop-color="#f7a352"/><stop offset="1" stop-color="#f09a45"/></linearGradient>
<linearGradient id="momo-tail" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffbb6e"/><stop offset="1" stop-color="#ec9040"/></linearGradient>
<radialGradient id="momo-cream" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#fbe6c6"/></radialGradient>
<linearGradient id="momo-iris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f7a43"/><stop offset=".5" stop-color="#4fbb62"/><stop offset="1" stop-color="#c9f59c"/></linearGradient>
<linearGradient id="momo-scarf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe8fb"/><stop offset="1" stop-color="#82c6ea"/></linearGradient>
<clipPath id="momo-bc"><path d="M48 120C44 94 76 80 110 82C150 82 170 100 170 126C170 150 146 161 108 161C70 161 50 148 48 120Z"/></clipPath>
<clipPath id="momo-hc"><path d="M116 62C118 41 138 28 161 28C185 28 204 42 206 63C207 70 210 75 214 79C209 80 207 82 206 85C208 88 210 91 211 94C206 93 202 95 199 98C190 110 175 114 161 114C146 114 130 110 121 98C118 95 114 93 109 94C110 91 112 88 114 85C113 82 111 80 106 79C110 75 115 69 116 62Z"/></clipPath>
</defs>
<g class="tail" fill="none" stroke-linecap="round">
<path d="M58 124C28 128 8 104 14 74C18 50 42 38 54 52C61 61 55 74 44 70" stroke="#7a4a2b" stroke-width="21"/>
<path d="M58 124C28 128 8 104 14 74C18 50 42 38 54 52C61 61 55 74 44 70" stroke="url(#momo-tail)" stroke-width="17"/>
<path d="M50 124C28 126 8 104 14 74C18 50 42 38 54 52C59 59 56 68 50 70" stroke="#df7f30" stroke-width="17" stroke-linecap="butt" stroke-dasharray="5 15" stroke-dashoffset="-8" opacity=".85"/>
<path d="M22 100C14 82 22 58 38 52" stroke="#ffd9a3" stroke-width="3" opacity=".6"/>
</g>
<g class="leg lb"><g transform="translate(-44 -2)" stroke="#7a4a2b" stroke-width="2" stroke-linejoin="round">
<path d="M130 131Q141 127 152 131L153 166C160 168 161 182 151 182L134 182C125 182 126 171 130 166Z" fill="#d97f34"/>
<path d="M129.6 167Q141 162 153.2 166C160 168 161 182 151 182L134 182C125 182 126 171 130 166Z" fill="#f1dcbc" stroke="none"/>
<path d="M130 166C126 171 125 182 134 182L151 182C161 182 160 168 153 166M147 177v4.5" fill="none" stroke-linecap="round"/>
</g></g>
<g class="leg lf"><g transform="translate(15 -2)" stroke="#7a4a2b" stroke-width="2" stroke-linejoin="round">
<path d="M130 131Q141 127 152 131L153 166C160 168 161 182 151 182L134 182C125 182 126 171 130 166Z" fill="#d97f34"/>
<path d="M129.6 167Q141 162 153.2 166C160 168 161 182 151 182L134 182C125 182 126 171 130 166Z" fill="#f1dcbc" stroke="none"/>
<path d="M130 166C126 171 125 182 134 182L151 182C161 182 160 168 153 166M147 177v4.5" fill="none" stroke-linecap="round"/>
</g></g>
<path d="M48 120C44 94 76 80 110 82C150 82 170 100 170 126C170 150 146 161 108 161C70 161 50 148 48 120Z" fill="url(#momo-fur)"/>
<g clip-path="url(#momo-bc)">
<path d="M178 104C160 110 152 120 150 130c-4 0-7 2-9 6c-5-1-9 1-11 5c-6-1-11 2-13 6c-8 0-16 4-22 12L180 172Z" fill="url(#momo-cream)"/>
<path d="M64 84l10-4c5 13 5 26-1 38c0-12-3-23-9-34zM83 76l10-1c4 14 3 28-3 40c1-13-1-26-7-39zM102 74l10 0c3 14 1 27-5 38c1-13-1-25-5-38zM44 110c9-2 17 0 23 5c-8 2-16 1-23-1zM46 127c8-1 15 2 20 7c-7 1-14-1-20-4z" fill="#df7f30" opacity=".85"/>
<path d="M60 100C70 88 92 84 110 86" fill="none" stroke="#ffe0b0" stroke-width="5" stroke-linecap="round" opacity=".45"/>
</g>
<path d="M48 120C44 94 76 80 110 82C150 82 170 100 170 126C170 150 146 161 108 161C70 161 50 148 48 120Z" fill="none" stroke="#7a4a2b" stroke-width="2"/>
<path d="M66 128C70 116 86 113 95 124" fill="none" stroke="#7a4a2b" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/>
<g class="leg rb"><g transform="translate(-62 0)">
<path d="M130 131Q141 127 152 131L153 166C160 168 161 182 151 182L134 182C125 182 126 171 130 166Z" fill="url(#momo-leg)"/>
<path d="M131 152c6-2 11-1 15 2c-5 2-10 1-15-2z" fill="#df7f30" opacity=".8"/>
<path d="M129.6 167Q141 162 153.2 166C160 168 161 182 151 182L134 182C125 182 126 171 130 166Z" fill="url(#momo-cream)"/>
<path d="M130 148L130 166C126 171 125 182 134 182L151 182C161 182 160 168 153 166L152.4 148M147 176.5v5M153 176q1 3 0 5.5" fill="none" stroke="#7a4a2b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</g></g>
<g class="leg rf"><g>
<path d="M130 131Q141 127 152 131L153 166C160 168 161 182 151 182L134 182C125 182 126 171 130 166Z" fill="url(#momo-leg)"/>
<path d="M131 154c6-2 11-1 15 2c-5 2-10 1-15-2z" fill="#df7f30" opacity=".8"/>
<path d="M129.6 167Q141 162 153.2 166C160 168 161 182 151 182L134 182C125 182 126 171 130 166Z" fill="url(#momo-cream)"/>
<path d="M130 148L130 166C126 171 125 182 134 182L151 182C161 182 160 168 153 166L152.4 148M147 176.5v5M153 176q1 3 0 5.5" fill="none" stroke="#7a4a2b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</g></g>
<g stroke="#7a4a2b" stroke-width="1.8" stroke-linejoin="round">
<path d="M116 97C121 132 177 143 190 103L160 90Z" fill="url(#momo-scarf)"/>
<path d="M154 127q3 2 3 6M170 126q4-3 7-9" fill="none" stroke="#5a9fca" stroke-width="1.4" stroke-linecap="round"/>
<g transform="translate(0 5)">
<path d="M139 122C143 129 147 135 152 139L143 145C138 138 135 131 133 124Z" fill="#6fb5dd"/>
<path d="M130 121C128 130 126 137 123 144L127.5 142L130.5 146.5L134.5 143.5L138 148C140 139 141 131 142 123Z" fill="url(#momo-scarf)"/>
<path d="M136 126C135 132 134 137 132 142" fill="none" stroke="#5a9fca" stroke-width="1.4" stroke-linecap="round"/>
<ellipse cx="136" cy="120" rx="7" ry="5.8" fill="#a9dcf6" transform="rotate(-18 136 120)"/>
<path d="M133 118q3-1.5 5 0" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>
</g>
</g>
<g class="head">
<g stroke="#7a4a2b" stroke-width="2" stroke-linejoin="round">
<path d="M121 52C119 32 122 15 128 6C141 12 151 22 156 34Z" fill="#f39c4a"/>
<path d="M169 32C175 20 187 10 198 5C204 16 206 33 203 50Z" fill="#f39c4a"/>
</g>
<path d="M126.5 44C125.5 32 127 22 130 15C137 20 143 27 147 34Z" fill="#ffb7b4"/>
<path d="M177 32C182 24 189 18 195 14C198 22 199 33 198 44Z" fill="#ffb7b4"/>
<path d="M128 46l2-11 3 7 3-10 3 8 4-7 2 9zM179 36l3-8 2 7 4-9 2 9 4-7 3 16z" fill="#fff3df"/>
<path d="M116 62C118 41 138 28 161 28C185 28 204 42 206 63C207 70 210 75 214 79C209 80 207 82 206 85C208 88 210 91 211 94C206 93 202 95 199 98C190 110 175 114 161 114C146 114 130 110 121 98C118 95 114 93 109 94C110 91 112 88 114 85C113 82 111 80 106 79C110 75 115 69 116 62Z" fill="url(#momo-face)"/>
<g clip-path="url(#momo-hc)">
<path d="M163 26l9 0c0 9-2 16-4.5 22c-2.5-6-4.5-13-4.5-22zM147 28l8-2c2 8 2 15 0 21c-4-5-7-11-8-19zM180 26l8 3c-1 7-4 13-8 18c-2-6-2-13 0-21zM110 63c8-1 15 1 20 5c-7 2-14 1-21-1zM107 76c8-2 15-1 21 3c-7 2-14 2-21 0zM209 62c-6 0-10 1-14 4c5 2 10 1 15 0zM213 74c-6-1-11 0-15 3c5 2 10 2 15 0z" fill="#df7f30" opacity=".85"/>
<path d="M132 42C142 33 158 31 172 33" fill="none" stroke="#ffe3b5" stroke-width="5" stroke-linecap="round" opacity=".4"/>
<path d="M171 83C160 81 148 87 148 96C148 106 160 110 171 108C182 110 195 106 195 96C195 87 182 81 171 83Z" fill="url(#momo-cream)"/>
</g>
<path d="M116 62C118 41 138 28 161 28C185 28 204 42 206 63C207 70 210 75 214 79C209 80 207 82 206 85C208 88 210 91 211 94C206 93 202 95 199 98C190 110 175 114 161 114C146 114 130 110 121 98C118 95 114 93 109 94C110 91 112 88 114 85C113 82 111 80 106 79C110 75 115 69 116 62Z" fill="none" stroke="#7a4a2b" stroke-width="2" stroke-linejoin="round"/>
<ellipse cx="134" cy="91" rx="8.5" ry="5.5" fill="#ff8f8f" opacity=".45"/><ellipse cx="203" cy="90" rx="6.5" ry="5" fill="#ff8f8f" opacity=".45"/>
<g class="eyes">
<ellipse cx="147" cy="72" rx="10.5" ry="12.5" fill="#3b2617"/><ellipse cx="189" cy="72" rx="9.8" ry="12.3" fill="#3b2617"/>
<ellipse cx="147" cy="72.8" rx="8.6" ry="10.6" fill="url(#momo-iris)"/><ellipse cx="189" cy="72.8" rx="8" ry="10.4" fill="url(#momo-iris)"/>
<ellipse cx="147.5" cy="72" rx="4.8" ry="6.8" fill="#1d140c"/><ellipse cx="189.5" cy="72" rx="4.5" ry="6.7" fill="#1d140c"/>
<circle cx="143.5" cy="67" r="3.7" fill="#fff"/><circle cx="185.8" cy="67" r="3.5" fill="#fff"/>
<circle cx="151" cy="77.5" r="1.7" fill="#fff" opacity=".9"/><circle cx="192.6" cy="77.5" r="1.6" fill="#fff" opacity=".9"/>
</g>
<path d="M166.5 85.5q4.5-2.5 9 0q0 3-4.5 5.5q-4.5-2.5-4.5-5.5z" fill="#ff8fa0" stroke="#7a4a2b" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M171 91v2.5q-4 5.5-9.5 2M171 93.5q4 5.5 9.5 2" fill="none" stroke="#7a4a2b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M152 93q-14-4-27-3M152 97q-13 1-25 7M192 93q10-4 23-4M192 97q10 1 21 6" fill="none" stroke="#7a4a2b" stroke-width="1.1" stroke-linecap="round" opacity=".55"/>
</g>
</svg>`;

/* 같은 페이지에 고양이가 여러 마리 들어가도(타이틀·걷기 장면) 각자 자기 그라데이션·클립을 쓰도록 id를 매번 새로 붙인다.
   id가 겹치면 숨겨진 화면(display:none)의 정의를 참조하게 되어 Chrome·Firefox 등에서 색이 빠진다. */
let _catN = 0;
function catSVG() { const n = ++_catN; return CAT_SVG.replace(/momo-/g, `momo${n}-`); }
