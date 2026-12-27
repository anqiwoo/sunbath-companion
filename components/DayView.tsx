"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import {
  DayForecast,
  HourlyWeather,
  getScoreColor,
  getScoreBg,
} from "@/lib/weather";
import {
  Thermometer,
  Wind,
  Cloud,
  Droplets,
  Sun,
  Eye,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface DayViewProps {
  day: DayForecast;
}

export function DayView({ day }: DayViewProps) {
  const [selected, setSelected] = useState<HourlyWeather | null>(
    day.bestWindow?.[0] ?? day.bestHour ?? null
  );
  const [showChart, setShowChart] = useState(false);

  const daylightHours = day.hours.filter((h) => h.solarElevation > 0);

  const chartData = day.hours.map((h) => ({
    time: h.displayHour,
    score: h.score,
  }));

  return (
    <div className="space-y-3">
      {/* Sunrise / sunset row */}
      <div className="flex justify-center gap-2 text-xs">
        <MiniPill icon="🌅" label="Sunrise" value={day.sunriseTime ?? "--"} />
        <MiniPill icon="🌇" label="Sunset" value={day.sunsetTime ?? "--"} />
        <MiniPill icon="☀️" label="Daylight" value={`${Math.round(day.daylightHours)}h`} />
      </div>

      {/* Compact hourly timeline */}
      <div>
        <div className="flex items-center justify-between px-1 mb-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Hourly scores</span>
          <button
            onClick={() => setShowChart((s) => !s)}
            className="text-[10px] font-bold text-amber-400 hover:text-amber-500 flex items-center gap-0.5"
          >
            {showChart ? "Hide chart" : "Show chart"}
            {showChart ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>
        <div className="flex gap-1 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
          {daylightHours.map((h) => (
            <button
              key={h.iso}
              onClick={() => setSelected(h)}
              className={`shrink-0 flex flex-col items-center justify-center min-w-[44px] py-1.5 px-1 rounded-xl border-2 transition-all ${
                selected?.iso === h.iso
                  ? "border-amber-400 bg-amber-50 scale-105"
                  : "border-transparent bg-white hover:bg-amber-50/50"
              }`}
            >
              <span className="text-[10px] font-bold text-slate-400">{h.displayHour}</span>
              <span
                className={`text-sm font-extrabold ${getScoreColor(h.score, false)}`}
              >
                {h.score}
              </span>
              <div className={`w-6 h-1 rounded-full mt-0.5 ${getScoreBg(h.score)}`} />
            </button>
          ))}
        </div>
      </div>

      {/* Expandable chart */}
      <AnimatePresence>
        {showChart && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <Card className="border-0 shadow-sm rounded-2xl bg-white">
              <CardContent className="p-3">
                <div className="h-[140px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#fbbf24" stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis
                        dataKey="time"
                        tick={{ fontSize: 10, fill: "#94a3b8", fontWeight: 700 }}
                        interval={3}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[0, 100]}
                        tick={{ fontSize: 10, fill: "#94a3b8" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "12px",
                          border: "none",
                          boxShadow: "0 10px 25px -5px rgba(0,0,0,0.08)",
                        }}
                        labelStyle={{ color: "#475569", fontWeight: 700 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="score"
                        stroke="#fbbf24"
                        strokeWidth={2}
                        fill="url(#scoreGrad)"
                        activeDot={{ r: 4, strokeWidth: 0, fill: "#f59e0b" }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact selected hour details */}
      <AnimatePresence mode="wait">
        {selected && (
          <motion.div
            key={selected.iso}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.2 }}
          >
            <Card className="border-0 shadow-sm rounded-2xl bg-white overflow-hidden">
              <div className={`h-1.5 ${getScoreBg(selected.solarElevation > 0 ? selected.score : 0)}`} />
              <CardContent className="p-3">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{selected.displayTime}</span>
                    <div className={`text-xl font-extrabold ${getScoreColor(selected.solarElevation > 0 ? selected.score : 0, false)}`}>
                      {selected.solarElevation > 0 ? `${selected.score}/100` : "Night"}
                    </div>
                  </div>
                  <div className="text-right text-xs text-slate-500 font-medium max-w-[55%]">
                    {selected.reason}
                  </div>
                </div>

                {selected.solarElevation > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    <CuteMetric icon={<Thermometer className="h-3.5 w-3.5" />} value={`${selected.tempF}°F`} sub={`${selected.tempC}°C`} />
                    <CuteMetric icon={<Sun className="h-3.5 w-3.5" />} value={`UV ${selected.uvIndex}`} sub={uvLabel(selected.uvIndex)} />
                    <CuteMetric icon={<Cloud className="h-3.5 w-3.5" />} value={`${Math.round(selected.cloudCover)}%`} sub="clouds" />
                    <CuteMetric icon={<Wind className="h-3.5 w-3.5" />} value={`${selected.windSpeedMph}`} sub="mph" />
                    <CuteMetric icon={<Droplets className="h-3.5 w-3.5" />} value={`${selected.precipitationProbability}%`} sub="rain" />
                    <CuteMetric icon={<Eye className="h-3.5 w-3.5" />} value={selected.aqi ? `${selected.aqi}` : "—"} sub="AQI" />
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MiniPill({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-xl shadow-sm border border-amber-100">
      <span className="text-sm">{icon}</span>
      <div className="leading-tight">
        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">{label}</div>
        <div className="text-xs font-extrabold text-slate-700">{value}</div>
      </div>
    </div>
  );
}

function CuteMetric({
  icon,
  value,
  sub,
}: {
  icon: React.ReactNode;
  value: string;
  sub: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center bg-amber-50/60 rounded-xl p-2">
      <div className="text-amber-400 mb-0.5">{icon}</div>
      <div className="text-sm font-extrabold text-slate-700">{value}</div>
      <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">{sub}</div>
    </div>
  );
}

function uvLabel(uv: number): string {
  if (uv <= 2) return "low";
  if (uv <= 5) return "moderate";
  if (uv <= 7) return "high";
  if (uv <= 10) return "very high";
  return "extreme";
}
