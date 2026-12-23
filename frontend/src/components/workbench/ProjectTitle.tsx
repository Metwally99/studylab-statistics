import styles from "./ProjectTitle.module.css";

export function ProjectTitle({
  intro = false,
  custom = false,
}: {
  intro?: boolean;
  custom?: boolean;
}) {
  return (
    <div className={styles.brand} data-intro={intro}>
      <svg className={styles.mark} viewBox="0 0 80 64" aria-hidden="true">
        {["#548fff", "#44ccfa", "#48e4b7"].map((color, i) => {
          const peak = 30 - i * 10;
          return (
            <g key={color} transform={`translate(${i * 16},0)`}>
              <path
                d={`M1 54 C16 54 14 ${peak} 24 ${peak} S32 54 47 54`}
                pathLength="1"
                stroke={color}
                strokeWidth="2.7"
                strokeLinecap="round"
                fill={color}
                fillOpacity=".12"
                style={{ animationDelay: `${i * 100}ms` }}
              />
              <circle cx="24" cy={peak} r="3.2" fill={color} />
            </g>
          );
        })}
      </svg>
      <div className={styles.copy}>
        <div className={styles.method}>
          <span>Repeated measures ANOVA</span>
          <span className={styles.periods}>
            <b>G1</b>
            <b>G2</b>
            <b>G3</b>
          </span>
        </div>
        <h1 className={styles.title}>
          Student Learning <span>Progress Over Time</span>
        </h1>
        {!intro && (
          <p className={styles.source}>
            {custom ? "Custom dataset" : "UCI Student Performance"}
            <span>One-way within-subjects design</span>
          </p>
        )}
      </div>
    </div>
  );
}
