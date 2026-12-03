import styles from '../pages/WeatherStep.module.css';

/**
 * 根据 weatherId 渲染对应的 CSS 动画场景
 * 每种天气需要的子元素不同（雨滴、云朵等）
 */
export default function WeatherScene({ weatherId, cssClass }) {
    const renderInner = () => {
        switch (weatherId) {
            case 'heavy_storm':
                return (
                    <>
                        <div className={styles.rainExtra1} />
                        <div className={styles.rainExtra2} />
                        <div className={styles.rainExtra3} />
                        <div className={styles.lightning} />
                    </>
                );
            case 'sandstorm':
                return (
                    <>
                        <div className={styles.sandLayer1} />
                        <div className={styles.sandLayer2} />
                    </>
                );
            case 'heavy_fog':
                return (
                    <>
                        <div className={styles.fogLayer1} />
                        <div className={styles.fogLayer2} />
                        <div className={styles.fogLayer3} />
                    </>
                );
            case 'drizzle':
                return (
                    <>
                        <div className={styles.drop} />
                        <div className={styles.drop} />
                        <div className={styles.drop} />
                        <div className={styles.drop} />
                        <div className={styles.drop} />
                        <div className={styles.drop} />
                    </>
                );
            case 'cloudy':
                return (
                    <>
                        <div className={`${styles.cloud} ${styles.cloud1}`} />
                        <div className={`${styles.cloud} ${styles.cloud2}`} />
                    </>
                );
            case 'partly_cloudy':
                return (
                    <>
                        <div className={styles.sunPeek} />
                        <div className={`${styles.cloud} ${styles.cloud1}`} />
                    </>
                );
            case 'rainbow':
                return (
                    <>
                        <div className={styles.arcWrap}>
                            <div className={`${styles.band} ${styles.band1}`} />
                            <div className={`${styles.band} ${styles.band2}`} />
                            <div className={`${styles.band} ${styles.band3}`} />
                            <div className={`${styles.band} ${styles.band4}`} />
                        </div>
                        <div className={`${styles.sparkle} ${styles.sparkle1}`} />
                        <div className={`${styles.sparkle} ${styles.sparkle2}`} />
                        <div className={`${styles.sparkle} ${styles.sparkle3}`} />
                    </>
                );
            case 'sunny':
                return (
                    <>
                        <div className={styles.sunWrap}>
                            <div className={styles.ray} />
                            <div className={styles.ray} />
                            <div className={styles.ray} />
                            <div className={styles.ray} />
                            <div className={styles.ray} />
                            <div className={styles.ray} />
                            <div className={styles.ray} />
                            <div className={styles.ray} />
                        </div>
                        <div className={styles.sun} />
                    </>
                );
            default:
                return null;
        }
    };

    return (
        <div className={`${styles.scene} ${styles[cssClass] || ''}`}>
            {renderInner()}
        </div>
    );
}