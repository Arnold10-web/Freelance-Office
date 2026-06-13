import React, { useState, useEffect } from "react";
import { getCurrencyConfig, convertAmount } from "../utils/currency";

interface AnimatedCounterProps {
  usdValue: number;
  currencyCode: string;
  decimals?: number;
  duration?: number; // Animation duration in ms
}

export default function AnimatedCounter({
  usdValue,
  currencyCode,
  decimals,
  duration = 1000
}: AnimatedCounterProps) {
  const config = getCurrencyConfig(currencyCode);
  const targetConvertedValue = convertAmount(usdValue, currencyCode);

  const [currentValue, setCurrentValue] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    const startValue = 0;
    const endValue = targetConvertedValue;

    if (endValue === 0) {
      setCurrentValue(0);
      return;
    }

    let animationFrameId: number;

    const animate = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      
      // Easing out cubic: progress = 1 - (1 - progress) ^ 3
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      
      const current = startValue + (endValue - startValue) * easedProgress;
      setCurrentValue(current);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate);
      } else {
        setCurrentValue(endValue);
      }
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [targetConvertedValue, duration]);

  // Determine standard decimal points to format
  const finalDecimals = decimals !== undefined ? decimals : (config.rate >= 100 ? 0 : 2);
  const roundedVal = Math.round(currentValue * Math.pow(10, finalDecimals)) / Math.pow(10, finalDecimals);
  const formattedNumber = roundedVal.toLocaleString(undefined, {
    minimumFractionDigits: finalDecimals,
    maximumFractionDigits: finalDecimals,
  });

  return (
    <span>
      {config.formatString.replace("VALUE", formattedNumber)}
    </span>
  );
}
