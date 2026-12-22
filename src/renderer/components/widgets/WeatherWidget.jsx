import React, { useState, useEffect } from 'react';
import { Cloud, Sun, CloudRain, CloudSnow, Wind, Droplets } from 'lucide-react';
import GlassCard from '../ui/GlassCard';

const WMO_CODE_MAP = {
  0: { label: 'Clear Sky', Icon: Sun },
  1: { label: 'Mainly Clear', Icon: Sun },
  2: { label: 'Partly Cloudy', Icon: Cloud },
  3: { label: 'Overcast', Icon: Cloud },
  45: { label: 'Foggy', Icon: Cloud },
  48: { label: 'Icy Fog', Icon: Cloud },
  51: { label: 'Light Drizzle', Icon: CloudRain },
  61: { label: 'Light Rain', Icon: CloudRain },
  71: { label: 'Light Snow', Icon: CloudSnow },
  80: { label: 'Showers', Icon: CloudRain },
  95: { label: 'Thunderstorm', Icon: CloudRain },
};

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function WeatherWidget() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('https://api.open-meteo.com/v1/forecast?latitude=18.52&longitude=73.86&current=temperature_2m,weathercode,windspeed_10m,relativehumidity_2m&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=Asia%2FKolkata&forecast_days=5')
      .then(r => r.json())
      .then(data => {
        setWeather(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <GlassCard className="p-4 h-full flex items-center justify-center">
        <div className="text-[var(--text-muted)] text-xs animate-pulse">Loading weather...</div>
      </GlassCard>
    );
  }

  if (!weather) {
    return (
      <GlassCard className="p-4 h-full flex items-center justify-center">
        <div className="text-[var(--text-muted)] text-xs">Weather unavailable</div>
      </GlassCard>
    );
  }

  const code = weather.current?.weathercode ?? 0;
  const { label, Icon } = WMO_CODE_MAP[code] || WMO_CODE_MAP[0];
  const temp = Math.round(weather.current?.temperature_2m ?? 0);
  const wind = Math.round(weather.current?.windspeed_10m ?? 0);
  const humidity = weather.current?.relativehumidity_2m ?? 0;
  const forecast = weather.daily;

  return (
    <GlassCard className="p-4 h-full flex flex-col justify-between relative overflow-hidden">
      <div>
        <h4 className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">WEATHER</h4>
        <div className="text-[11px] text-[var(--text-secondary)]">Pune, India</div>
      </div>

      <div className="flex items-center justify-between mt-2">
        <div className="flex items-start">
          <span className="text-4xl font-light text-[var(--text-primary)] tracking-tighter">{temp}°C</span>
        </div>
        <div className="flex flex-col items-end">
          <Icon size={32} className="text-[var(--text-secondary)] mb-1" />
          <span className="text-[10px] text-[var(--text-secondary)]">{label}</span>
        </div>
      </div>

      <div className="flex gap-3 text-[var(--text-muted)] mt-1">
        <div className="flex items-center gap-1">
          <Wind size={11} /><span className="text-[9px]">{wind} km/h</span>
        </div>
        <div className="flex items-center gap-1">
          <Droplets size={11} /><span className="text-[9px]">{humidity}%</span>
        </div>
      </div>

      {forecast && (
        <div className="flex gap-2 mt-3 pt-3 border-t border-[var(--border-color)]">
          {forecast.time?.slice(1, 5).map((dateStr, i) => {
            const dayCode = forecast.weathercode?.[i + 1] ?? 0;
            const { Icon: DayIcon } = WMO_CODE_MAP[dayCode] || WMO_CODE_MAP[0];
            const dayLabel = DAY_LABELS[new Date(dateStr).getDay()];
            const maxT = Math.round(forecast.temperature_2m_max?.[i + 1] ?? 0);
            return (
              <div key={dateStr} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[9px] text-[var(--text-muted)]">{dayLabel}</span>
                <DayIcon size={12} className="text-[var(--text-secondary)]" />
                <span className="text-[9px] text-[var(--text-secondary)]">{maxT}°</span>
              </div>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}