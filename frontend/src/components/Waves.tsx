const wave = (y: number, amp: number, close = false) => {
  let d = `M0 ${y} Q180 ${y - amp} 360 ${y}`;
  for (let i = 2; i <= 8; i++) d += ` T${360 * i} ${y}`;
  return close ? `${d} V240 H0 Z` : d;
};

/** Composição da abertura: camadas roxas em profundidade e linha ciano. */
export function HeroWaves() {
  return (
    <>
      <svg className="wv wv-lines" viewBox="0 0 2880 600" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <g className="drift s1" fill="none" stroke="#fff" strokeWidth="1.5" vectorEffect="non-scaling-stroke" opacity=".16">
          <path d={wave(150, 90)} /><path d={wave(220, 70)} /><path d={wave(290, 50)} />
        </g>
      </svg>
      <svg className="wv wv-base" viewBox="0 0 2880 240" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <g className="drift s2"><path d={wave(70, 70, true)} fill="#5A4AD6" opacity=".65" /></g>
        <g className="drift s3"><path d={wave(105, 56, true)} fill="#6C5CE7" /></g>
        <g className="drift s4"><path d={wave(125, 40)} fill="none" stroke="#26C6DA" strokeWidth="2.5" vectorEffect="non-scaling-stroke" /></g>
        <g className="drift s5"><path d={wave(160, 34, true)} fill="#2F2680" /></g>
      </svg>
    </>
  );
}

export function WaveBottom({ color }: { color: string }) {
  return (
    <svg className="wv wv-base how-wave" viewBox="0 0 2880 240" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <g className="drift s5"><path d={wave(160, 34, true)} fill={color} /></g>
    </svg>
  );
}

/** Borda ondulada no topo de uma seção; `color` é a cor da seção anterior. */
export function WaveEdge({ color, v = 1 }: { color: string; v?: 1 | 2 }) {
  const d = v === 1
    ? "M0 0 H1440 V38 C1200 90 960 0 720 40 S240 84 0 30 Z"
    : "M0 0 H1440 V30 C1180 0 1000 86 720 46 S220 10 0 56 Z";
  return (
    <svg className="edge" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={d} fill={color} />
    </svg>
  );
}

/** Linhas finas de onda para áreas expressivas (chamada final). */
export function WaveLines() {
  return (
    <svg className="wv wv-lines" viewBox="0 0 2880 600" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <g className="drift s1" fill="none" stroke="#26C6DA" strokeWidth="1.5" vectorEffect="non-scaling-stroke" opacity=".5">
        <path d={wave(420, 60)} />
      </g>
      <g className="drift s2" fill="none" stroke="#fff" strokeWidth="1.5" vectorEffect="non-scaling-stroke" opacity=".18">
        <path d={wave(470, 80)} /><path d={wave(520, 50)} />
      </g>
    </svg>
  );
}

const pts: [number, number][] = [[24, 36], [114, 36], [204, 78], [294, 120], [364, 152]];
const curve = pts.reduce((s, [x, y], i) => {
  if (!i) return `M${x} ${y}`;
  const m = (pts[i - 1][0] + x) / 2;
  return `${s} C${m} ${pts[i - 1][1]} ${m} ${y} ${x} ${y}`;
}, "");

/** Atividade de um cliente: do ritmo regular ao afastamento. */
export function ActivityCurve({ label }: { label: string }) {
  return (
    <svg className="curve" viewBox="0 0 400 190" role="img" aria-label={label}>
      <line x1="10" y1="176" x2="392" y2="176" stroke="#C9C5EE" />
      <path className="draw" d={curve} fill="none" stroke="#6C5CE7" strokeWidth="4" strokeLinecap="round" />
      <path d="M364 152 L392 152" stroke="#26C6DA" strokeWidth="4" strokeDasharray="3 8" strokeLinecap="round" />
      {pts.slice(0, 4).map(([x, y]) => <circle key={x} cx={x} cy={y} r="7" fill="#6C5CE7" />)}
      <circle cx="364" cy="152" r="7" fill="#fff" stroke="#303F9F" strokeWidth="3" />
    </svg>
  );
}
