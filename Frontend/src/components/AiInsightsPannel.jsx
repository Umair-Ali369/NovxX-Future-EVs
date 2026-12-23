// FILE: Frontend/src/components/AiInsightsPannel.jsx
// REPLACE ENTIRE FILE

import { useEffect, useRef } from "react";
import { useAI } from "../context/AIContext";

const Badge = () => (
  <span className="text-xs px-2 py-0.5 rounded-full bg-[#44ACFF]/10 text-[#44ACFF] border border-[#44ACFF]/20">
    AI-generated
  </span>
);

const AiInsightsPanel = ({ calculationData }) => {
  const { aiInsights, aiLoading, aiError, generateInsights, clearAI } =
    useAI();
  const called = useRef(false);

  useEffect(() => {
    if (!calculationData || called.current) return;
    called.current = true;
    generateInsights(calculationData);
  }, [calculationData, generateInsights]);

  // When this panel goes away (Reset / new calculation) drop its tips so an
  // old result can never flash on the next one
  useEffect(() => () => clearAI(), [clearAI]);

  const hasInsights = aiInsights && aiInsights.length > 0;

  // Loading state (also covers the first frame before the request starts)
  if (aiLoading || (!hasInsights && !aiError)) {
    return (
      <div className="mt-4 rounded-xl border border-[#44ACFF]/20 bg-[#44ACFF]/5 p-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-[#44ACFF] text-sm font-semibold">
            ✦ AI Insights
          </span>
          <Badge />
        </div>
        <div className="flex flex-col gap-2">
          <div className="skeleton h-3 rounded w-full" />
          <div className="skeleton h-3 rounded w-5/6" />
          <div className="skeleton h-3 rounded w-4/6" />
        </div>
      </div>
    );
  }

  // AI unavailable: calm notice, the calculator results above still stand
  if (aiError || !hasInsights) {
    return (
      <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
        <p className="text-sm font-semibold text-gray-300">✦ AI Insights</p>
        <p className="text-sm text-gray-400">
          AI tips are unavailable right now. Your results and insights above are
          not affected.
        </p>
        <button
          onClick={() => generateInsights(calculationData)}
          className="self-start text-xs px-3 py-1.5 rounded-full border border-[#44ACFF]/30 text-[#44ACFF] hover:bg-[#44ACFF]/10 transition-colors"
        >
          ↺ Try again
        </button>
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-xl border border-[#44ACFF]/20 bg-[#44ACFF]/5 p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[#44ACFF] text-sm font-semibold">
          ✦ AI Insights
        </span>
        <Badge />
      </div>
      <ul className="flex flex-col gap-2">
        {aiInsights.map((insight, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
            <span className="text-[#44ACFF] mt-0.5 shrink-0">✦</span>
            {insight}
          </li>
        ))}
      </ul>
      <p className="text-xs text-gray-500 mt-3">
        AI-generated advice based on your estimates. Not a guarantee.
      </p>
    </div>
  );
};

export default AiInsightsPanel;