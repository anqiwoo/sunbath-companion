"use client";

import { useState, useEffect, useCallback } from "react";
import { Sun, MapPin, Loader2, Info, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { LocationSearch } from "./LocationSearch";
import { DayView } from "./DayView";
import {
  getForecast,
  GeoResult,
  DayForecast,
  getScoreColor,
  getLabelText,
} from "@/lib/weather";
import { DEFAULT_LOCATION } from "@/lib/config";
import type { HourlyWeather } from "@/lib/weather";

const defaultLocation: GeoResult = {
  id: 5392171,
  ...DEFAULT_LOCATION,
  country_code: "US",
  timezone: "America/Los_Angeles",
};

export function SunbathApp() {
  const [location, setLocation] = useState<GeoResult>(defaultLocation);
  const [days, setDays] = useState<DayForecast[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showScoreInfo, setShowScoreInfo] = useState(false);

  const load = useCallback(async (loc: GeoResult) => {
    setLoading(true);
    setError("");
    try {
      const { days } = await getForecast(loc.latitude, loc.longitude);
      setDays(days);
      setActiveIndex(0);
    } catch (e) {
      setError("Failed to load forecast. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(location);
  }, [location, load]);

  const displayLocation = [location.name, location.admin1, location.country]
    .filter(Boolean)
    .join(", ");

  const currentDay = days[activeIndex];
  const best = currentDay?.bestWindow;
  const bestHour = currentDay?.bestHour;

  return (
    <div className="min-h-screen bg-[#FFF8F0] text-slate-700">
      <div className="max-w-3xl mx-auto px-4 py-6 md:py-10">
        {/* Compact header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-3"
        >
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800 leading-tight">
            <span className="mr-2">☀️</span>Your perfect sun time
          </h1>
        </motion.div>

        {/* Search */}
        <div className="max-w-xs mx-auto mb-3">
          <LocationSearch value={location} onChange={setLocation} />
        </div>

        {error && (
          <div className="max-w-sm mx-auto mb-4 p-3 rounded-2xl bg-rose-100 text-rose-700 text-sm font-semibold text-center">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-amber-400 mb-2" />
            <p className="text-slate-400 text-sm font-semibold">Finding sunshine…</p>
          </div>
        )}

        {/* Main glanceable card */}
        {!loading && currentDay && (
          <AnimatePresence mode="wait">
            <motion.div
              key={location.id + activeIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="space-y-4"
            >
              {/* Day selector */}
              <div className="flex gap-2 justify-center overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
                {days.map((day, idx) => {
                  const isActive = idx === activeIndex;
                  const topScore = day.bestHour?.score ?? 0;
                  return (
                    <button
                      key={day.isoDate}
                      onClick={() => setActiveIndex(idx)}
                      className={`shrink-0 flex flex-col items-center min-w-[68px] py-2 px-3 rounded-2xl border-2 transition-all ${
                        isActive
                          ? "border-amber-400 bg-white shadow-sm scale-105"
                          : "border-transparent bg-white/60 hover:bg-white"
                      }`}
                    >
                      <span className={`text-[10px] font-bold uppercase tracking-wide ${isActive ? "text-amber-500" : "text-slate-400"}`}>
                        {day.weekday.slice(0, 3)}
                      </span>
                      <span className={`text-sm font-extrabold ${isActive ? "text-slate-800" : "text-slate-500"}`}>
                        {day.monthDay.split(" ")[1]}
                      </span>
                      <span className={`text-xs font-extrabold ${getScoreColor(topScore, false)}`}>
                        {topScore > 0 ? topScore : "—"}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Compact score + recommendations card */}
              <Card className="border-0 shadow-[0_6px_20px_rgb(251,191,36,0.15)] rounded-3xl bg-gradient-to-br from-white to-amber-50/60 overflow-hidden">
                <CardContent className="p-4 md:p-5">
                  <div className="flex items-center gap-4">
                    {/* Score circle */}
                    <div className="shrink-0 relative">
                      <div
                        className={`w-20 h-20 md:w-24 md:h-24 rounded-full flex flex-col items-center justify-center shadow-inner bg-white border-4 ${
                          bestHour
                            ? bestHour.score >= 75
                              ? "border-amber-300"
                              : bestHour.score >= 60
                              ? "border-orange-300"
                              : "border-slate-200"
                            : "border-slate-200"
                        }`}
                      >
                        <span
                          className={`text-3xl md:text-4xl font-extrabold ${
                            bestHour ? getScoreColor(bestHour.score, false) : "text-slate-400"
                          }`}
                        >
                          {bestHour ? bestHour.score : "—"}
                        </span>
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                          score
                        </span>
                      </div>

                      <Tooltip>
                        <TooltipTrigger className="absolute -top-1 -right-1 p-1 bg-white rounded-full shadow-md border border-amber-100 text-amber-400 hover:text-amber-600">
                          <Info className="h-3 w-3" />
                        </TooltipTrigger>
                        <TooltipContent
                          side="right"
                          className="max-w-[240px] p-3 rounded-2xl text-xs leading-relaxed"
                        >
                          <p className="font-bold text-slate-800 mb-1">Sun Score</p>
                          <p className="text-slate-600">
                            0–100 from UV, temp, clouds, wind, rain, air quality, and sun angle. 90+ perfect · 75+ great · 60+ good.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>

                    {/* Main info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 text-slate-400 text-xs font-bold mb-0.5">
                        <MapPin className="h-3 w-3 text-amber-400" />
                        <span className="truncate">{displayLocation}</span>
                      </div>
                      <div className="text-sm font-bold text-amber-500 mb-1">
                        {currentDay.weekday}, {currentDay.monthDay}
                      </div>

                      {bestHour && bestHour.score >= 35 ? (
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Best ~30 min</span>
                              <div className="text-lg font-extrabold text-slate-800 leading-none">{bestHour.displayTime}</div>
                            </div>
                            {best && (
                              <div>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Widest</span>
                                <div className="text-lg font-extrabold text-slate-800 leading-none">{formatWindowTime(best)}</div>
                              </div>
                            )}
                          </div>
                          <p className="text-slate-500 text-xs truncate">
                            {best ? windowReason(best, bestHour) : bestHour.reason}
                          </p>
                        </div>
                      ) : (
                        <p className="text-slate-500 text-xs">Not ideal for sunbathing today.</p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Day view */}
              <DayView day={currentDay} />
            </motion.div>
          </AnimatePresence>
        )}

        {/* Compact expandable footer */}
        {!loading && (
          <div className="mt-4 space-y-2">
            <button
              onClick={() => setShowScoreInfo((s) => !s)}
              className="w-full flex items-center justify-center gap-1 text-[10px] font-bold text-amber-500 hover:text-amber-600 transition-colors"
            >
              <Info className="h-3 w-3" />
              How is the Sun Score calculated?
              {showScoreInfo ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>

            <AnimatePresence>
              {showScoreInfo && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <Card className="border-0 shadow-sm rounded-2xl bg-white">
                    <CardContent className="p-3 text-xs text-slate-600 leading-relaxed space-y-2">
                      <p>
                        <strong className="text-slate-800">Sun Score</strong> is 0–100 based on UV index, temperature, clouds, wind, rain chance, air quality, and sun angle.
                      </p>
                      <p className="text-[10px] text-slate-400">
                        90+ perfect · 75+ great · 60+ good · 35–59 fair · below 35 poor. Not medical advice — wear sunscreen!
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>

            <p className="text-center text-[10px] text-slate-400">
              Data from{" "}
              <a href="https://open-meteo.com" target="_blank" rel="noreferrer" className="underline">
                Open-Meteo
              </a>
              . Made for fun ☀️
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function formatWindowTime(window: HourlyWeather[]): string {
  if (window.length === 1) return window[0].displayTime;
  return `${window[0].displayTime} – ${window[window.length - 1].displayTime}`;
}

function windowReason(window: HourlyWeather[], peak: HourlyWeather): string {
  const avgUv = window.reduce((sum, h) => sum + h.uvIndex, 0) / window.length;
  const avgTempF = window.reduce((sum, h) => sum + h.tempF, 0) / window.length;
  const avgTempC = window.reduce((sum, h) => sum + h.tempC, 0) / window.length;
  return `UV ${avgUv.toFixed(1)} · ${Math.round(avgTempF)}°F / ${Math.round(avgTempC)}°C · ${peak.reason}`;
}
