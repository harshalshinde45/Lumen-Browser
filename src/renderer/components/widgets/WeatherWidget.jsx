import React, { useState, useEffect, useContext, useCallback } from 'react';
import { Cloud, Sun, CloudRain, CloudSnow, Wind, Droplets, MapPin, RefreshCw, Check } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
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
const DEFAULT_CITY = { name: 'Pune, India', lat: 18.52, lon: 73.86 };

export default function WeatherWidget() {
  const { settings, updateSettings } = useContext(BrowserContext);
  const city = settings.weatherCity || DEFAULT_CITY;

  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingCity, setEditingCity] = useState(false);
  const [cityInput, setCityInput] = useState('');
  const [cityError, setCityError] = useState('');

  const fetchWeather = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,weathercode,windspeed_10m,relativehumidity_2m&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`
      );
      const data = await res.json();
      setWeather(data);
    } catch {
      setWeather(null);
    } finally {
      setLoading(false);
    }
  }, [city.lat, city.lon]);

  useEffect(() => {
    void fetchWeather();
  }, [fetchWeather]);

  const handleSaveCity = async (e) => {
    e.preventDefault();
    if (!cityInput.trim()) return;
    setCityError('');
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityInput.trim())}&count=1&language=en&format=json`
      );
      const data = await res.json();
      const match = data?.results?.[0];
      if (!match) {
        setCityError('City not found');
        return;
      }
      const label = [match.name, match.country].filter(Boolean).join(', ');
      updateSettings({
        weatherCity: { name: label, lat: match.latitude, lon: match.longitude },
      });
      setCityInput('');
      setEditingCity(false);
    } catch {
      setCityError('Lookup failed');
    }
  };

  if (loading && !weather) {
    return (
      <GlassCard className="p-4 h-full min-h-[210px] flex flex-col justify-between">
        <div>
          <h3 className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-1">
            Weather
          </h3>
          <div className="text-xs text-[var(--text-muted)] truncate">{city.name}</div>
        </div>
        <div className="space-y-2.5 my-2">
          <div className="h-8 w-20 rounded-[var(--radius-sm)] bg-[var(--bg-hover)] animate-pulse" />
          <div className="h-3 w-28 rounded-[var(--radius-sm)] bg-[var(--bg-hover)] animate-pulse" />
        </div>
        <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-[var(--border-color)]">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-9 rounded-[var(--radius-sm)] bg-[var(--bg-hover)] animate-pulse" />
          ))}
        </div>
      </GlassCard>
    );
  }

  if (!weather) {
    return (
      <GlassCard className="p-4 h-full min-h-[210px] flex flex-col items-center justify-center gap-2">
        <div className="text-[var(--text-secondary)] text-xs">Weather unavailable</div>
        <button
          type="button"
          onClick={() => void fetchWeather()}
          className="px-2.5 py-1 rounded-[var(--radius-sm)] border border-[var(--border-color)] text-[11px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-1"
        >
          <RefreshCw size={11} /> Retry
        </button>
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
    <GlassCard className="p-4 h-full min-h-[210px] flex flex-col justify-between relative overflow-hidden">
      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <h3 className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
            Weather
          </h3>
          <button
            type="button"
            onClick={() => {
              setEditingCity((v) => !v);
              setCityError('');
            }}
            aria-label="Change weather city"
            title="Change location"
            className="p-1 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
          >
            <MapPin size={12} />
          </button>
        </div>

        {editingCity ? (
          <form onSubmit={handleSaveCity} className="space-y-1">
            <div className="flex items-center gap-1">
              <input
                autoFocus
                type="text"
                aria-label="Enter city name"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Escape') setEditingCity(false); }}
                placeholder="City (e.g. Tokyo)..."
                className="flex-1 min-w-0 h-7 px-2 rounded-[var(--radius-sm)] bg-[var(--bg-input)] border border-[var(--accent)] text-xs text-[var(--text-primary)] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Save city"
                className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent)] text-[var(--text-on-accent)] shrink-0"
              >
                <Check size={12} />
              </button>
            </div>
            {cityError && <p className="text-[11px] text-red-400">{cityError}</p>}
          </form>
        ) : (
          <div className="text-xs text-[var(--text-secondary)] truncate">{city.name}</div>
        )}
      </div>

      <div className="flex items-center justify-between mt-2">
        <span className="text-3xl font-light text-[var(--text-primary)] tracking-tight tabular-nums">
          {temp}°C
        </span>
        <div className="flex flex-col items-end">
          <Icon size={26} aria-hidden="true" className="text-[var(--text-secondary)] mb-0.5" />
          <span className="text-[11px] text-[var(--text-secondary)]">{label}</span>
        </div>
      </div>

      <div className="flex gap-3 text-[var(--text-secondary)] mt-1 tabular-nums">
        <div className="flex items-center gap-1 text-[11px]">
          <Wind size={12} aria-hidden="true" />
          <span>{wind} km/h</span>
        </div>
        <div className="flex items-center gap-1 text-[11px]">
          <Droplets size={12} aria-hidden="true" />
          <span>{humidity}%</span>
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
              <div key={dateStr} className="flex-1 flex flex-col items-center gap-1 tabular-nums">
                <span className="text-[11px] text-[var(--text-muted)]">{dayLabel}</span>
                <DayIcon size={13} aria-hidden="true" className="text-[var(--text-secondary)]" />
                <span className="text-[11px] text-[var(--text-secondary)]">{maxT}°</span>
              </div>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}
