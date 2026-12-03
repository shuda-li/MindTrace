import styles from './StepProgress.module.css';

export default function StepProgress({ current = 1, total = 3 }) {
    return (
        <div className={styles.container}>
            <span className={styles.label}>Step {current} of {total}</span>
            {Array.from({ length: total }).map((_, i) => {
                const step = i + 1;
                let className = styles.dot;
                if (step === current) className += ' ' + styles.dotActive;
                else if (step < current) className += ' ' + styles.dotDone;
                return <div key={i} className={className} />;
            })}
        </div>
    );
}