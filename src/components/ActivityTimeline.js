'use client';

import React, { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Calendar } from 'lucide-react';

const CustomDot = (props) => {
  const { cx, cy, payload } = props;
  const isWeekend = payload?.isWeekend;
  const isHoliday = payload?.isHoliday;

  if (!cx || !cy) return null;

  let strokeColor = 'var(--primary)';
  if (isWeekend) strokeColor = 'var(--danger)';
  if (isHoliday) strokeColor = 'var(--warning)';

  return (
    <circle
      cx={cx}
      cy={cy}
      r={4}
      stroke={strokeColor}
      strokeWidth={2}
      fill="var(--bg-card)"
    />
  );
};

const CustomTick = (props) => {
  const { x, y, payload, data } = props;
  const tickData = data.find((d) => d.date === payload.value);
  const isWeekend = tickData?.isWeekend;
  const isHoliday = tickData?.isHoliday;

  let fill = 'var(--chart-tick)';
  if (isWeekend) fill = 'var(--danger)';
  if (isHoliday) fill = 'var(--warning)';

  return (
    <text x={x} y={y + 15} textAnchor="middle" fill={fill} fontSize={10} fontWeight={500}>
      {tickData ? parseInt(tickData.date.split('-')[2], 10) : payload.value}
    </text>
  );
};

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const dataPoint = payload[0].payload;
    return (
      <div
        style={{
          background: 'var(--chart-tooltip-bg)',
          borderColor: 'var(--glass-border)',
          boxShadow: 'var(--shadow)',
        }}
        className="border p-3 rounded-xl text-xs backdrop-blur-xl"
      >
        <p className="text-[var(--text-secondary)] font-medium mb-1">
          {new Date(dataPoint.date).toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'short',
            day: 'numeric',
          })}
        </p>
        <p className="text-[var(--primary)] font-bold tabular-nums">
          {dataPoint.hours} Hours Worked
        </p>
        {dataPoint.isWeekend && (
          <p className="text-[var(--danger)] font-semibold mt-1">Weekend</p>
        )}
        {dataPoint.isHoliday && (
          <p className="text-[var(--warning)] font-semibold mt-0.5">Office Holiday</p>
        )}
      </div>
    );
  }
  return null;
};

export default function ActivityTimeline({ employeeId = 'all' }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTimeline = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/analytics/timeline?employeeId=${employeeId}`);
        if (!res.ok) throw new Error('Failed to fetch timeline');
        const timelineData = await res.json();
        setData(timelineData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchTimeline();
  }, [employeeId]);

  if (loading) {
    return (
      <div className="h-64 glass-panel rounded-2xl flex items-center justify-center gap-3 text-[var(--text-muted)] text-xs font-medium">
        <div className="spinner" />
        <span>Loading 30-day timeline...</span>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
              30-Day Activity Timeline
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">Daily logged hours across the last 30 days</p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--primary)]" /> Workday
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--danger)]" /> Weekend
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--warning)]" /> Holiday
          </span>
        </div>
      </div>

      <div className="h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--chart-grid)"
              vertical={true}
              horizontal={false}
            />
            <XAxis
              dataKey="date"
              tick={(props) => <CustomTick {...props} data={data} />}
              axisLine={{ stroke: 'var(--chart-grid)' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="monotone"
              dataKey="hours"
              stroke="var(--primary)"
              strokeWidth={2.5}
              dot={<CustomDot />}
              activeDot={{ r: 6, fill: 'var(--primary)', stroke: 'var(--bg-card)', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
