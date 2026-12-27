// The same artwork as public/logo/linai_mascot.svg. It is inline here because an <img> cannot change mood.
const STYLES = `
  .linai{overflow:visible}
  .linai *{transform-box:fill-box;transform-origin:center}
  .linai .la-all,.linai .la-up,.linai .la-foot,.linai .la-arm{transform-box:view-box}
  .linai .la-all{transform-origin:128px 206px;animation:la-breathe 2.8s ease-in-out infinite}
  .linai .la-up{transform-origin:84px 176px}
  .linai .la-foot{transform-origin:84px 190px}
  .linai .la-arm{transform-origin:108px 128px;animation:la-hold 2.8s ease-in-out infinite}
  .linai .la-eye{animation:la-blink 4.4s infinite}
  .linai .la-gaze{transition:transform .15s}
  .linai .la-spark{animation:la-twinkle 2.8s ease-in-out infinite}
  .linai .la-obj,.linai .la-smile{opacity:0}
  .linai.is-listen .la-waves,.linai.is-talk .la-bubble,.linai.is-happy .la-check{opacity:1;animation:la-pop .35s ease-out}
  .linai.is-listen .la-idle,.linai.is-talk .la-idle,.linai.is-happy .la-idle{opacity:0}
  .linai.is-listen .la-up{animation:la-lean 2s ease-in-out infinite}
  .linai.is-listen .la-waves path{animation:la-wave 1.2s infinite}
  .linai.is-listen .la-waves path:nth-child(2){animation-delay:.15s}
  .linai.is-listen .la-waves path:nth-child(3){animation-delay:.3s}
  .linai.is-think .la-up{animation:la-sway 2.6s ease-in-out infinite}
  .linai.is-think .la-gaze{transform:translate(5px,-6px)}
  .linai.is-think .la-foot{animation:la-tap .8s ease-in-out infinite}
  .linai.is-think .la-spark{animation:la-spin 1.4s ease-in-out infinite}
  .linai.is-talk .la-mouth{animation:la-talk .3s ease-in-out infinite alternate}
  .linai.is-talk .la-bubble circle{animation:la-dot .9s ease-in-out infinite}
  .linai.is-talk .la-bubble circle:nth-of-type(2){animation-delay:.15s}
  .linai.is-talk .la-bubble circle:nth-of-type(3){animation-delay:.3s}
  .linai.is-happy .la-all{animation:la-jump .85s ease-in-out infinite}
  .linai.is-happy .la-arm{animation:la-hello .42s ease-in-out infinite alternate}
  .linai.is-happy .la-eye{opacity:0;animation:none}
  .linai.is-happy .la-smile{opacity:1}
  @keyframes la-breathe{50%{transform:scale(.985,1.025)}}
  @keyframes la-hold{50%{transform:rotate(-7deg)}}
  @keyframes la-blink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}
  @keyframes la-twinkle{50%{transform:translateY(-5px) scale(.86)}}
  @keyframes la-lean{0%,100%{transform:rotate(3deg)}50%{transform:rotate(6deg)}}
  @keyframes la-sway{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(1deg)}}
  @keyframes la-tap{0%,60%,100%{transform:rotate(0)}30%{transform:rotate(-6deg)}}
  @keyframes la-spin{to{transform:rotate(180deg)}}
  @keyframes la-wave{0%,100%{opacity:.2}40%{opacity:1}}
  @keyframes la-talk{from{transform:scaleY(.5)}to{transform:scaleY(1.6)}}
  @keyframes la-dot{30%{transform:translateY(-6px)}60%{transform:none}}
  @keyframes la-jump{0%,100%{transform:scale(1.07,.9)}45%{transform:translateY(-20px) scale(.96,1.06)}}
  @keyframes la-hello{from{transform:rotate(-8deg)}to{transform:rotate(-38deg)}}
  @keyframes la-pop{from{transform:scale(.3)}70%{transform:scale(1.12)}to{transform:none}}
  @media (prefers-reduced-motion:reduce){.linai *{animation:none!important;transition:none!important}}
`;

/** Lin AI's mascot. It is decorative, so the text next to it must say what is happening. */
export function AssistantMascot({ mood = 'idle', size = 48 }) {
  return (
    <svg
      className={`linai is-${mood}`}
      viewBox="0 0 240 240"
      width={size}
      height={size}
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <style>{STYLES}</style>
      <g className="la-all">
        <g className="la-up">
          <path className="la-arm" d="M108 128Q126 130 134 114" fill="none" stroke="#6A2FD0" strokeWidth="13" strokeLinecap="round" />
          <path fill="#6A2FD0" d="M54 64A30 30 0 0 1 114 64V130Q114 138 118 142L122 146L90 206H80Q54 206 54 180Z" />
          <circle cx="65" cy="101" r="5" fill="#9B63EE" />
          <circle cx="103" cy="101" r="5" fill="#9B63EE" />
          <g className="la-gaze">
            <rect className="la-eye" x="66" y="64" width="11" height="23" rx="5.5" fill="#fff" />
            <rect className="la-eye" x="91" y="64" width="11" height="23" rx="5.5" fill="#fff" />
            <path className="la-smile" d="M63 80Q71 65 79 80M89 80Q97 65 105 80" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
            <path className="la-mouth" d="M76 100Q84 110 92 100Z" fill="#fff" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
          </g>
        </g>
        <g className="la-foot">
          <path fill="#D6409F" d="M118 142Q122 146 130 146H172A30 30 0 0 1 172 206H80Q67 206 60.5 199.5Z" />
          <path d="M126 176H172" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" />
        </g>
      </g>
      <g className="la-idle">
        <path className="la-spark" fill="#FFB020" d="M170 54Q175 83 204 88Q175 93 170 122Q165 93 136 88Q165 83 170 54Z" />
      </g>
      <g className="la-obj la-waves" fill="none" stroke="#FFB020" strokeWidth="8" strokeLinecap="round">
        <path d="M150 74Q160 90 150 106" />
        <path d="M168 64Q184 90 168 116" />
        <path d="M186 54Q208 90 186 126" />
      </g>
      <g className="la-obj la-bubble">
        <path fill="#FFB020" d="M150 54H194A14 14 0 0 1 208 68V86A14 14 0 0 1 194 100H166L150 114V100A14 14 0 0 1 136 86V68A14 14 0 0 1 150 54Z" />
        <circle cx="157" cy="77" r="4.5" fill="#2B1457" />
        <circle cx="172" cy="77" r="4.5" fill="#2B1457" />
        <circle cx="187" cy="77" r="4.5" fill="#2B1457" />
      </g>
      <g className="la-obj la-check">
        <circle cx="174" cy="80" r="32" fill="#FFB020" />
        <path d="M159 81L170 92L190 69" fill="none" stroke="#2B1457" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
