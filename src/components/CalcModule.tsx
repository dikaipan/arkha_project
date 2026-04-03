/**
 * CalcModule — ARKHA Survival Calculator
 * 100% offline. Kalori, air, bahan bakar, solar, navigasi Haversine
 */
import React, { useState, useCallback } from 'react';
import { Calculator, Users, Droplets, Zap, Sun, Navigation, RefreshCw, Map } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

type Tab = 'calories' | 'water' | 'fuel' | 'solar' | 'nav';

const TAB_CONFIG: Record<Tab, { label: string; icon: any; color: string }> = {
  calories: { label: 'Kalori',    icon: Users,      color: 'text-orange-400' },
  water:    { label: 'Air',       icon: Droplets,   color: 'text-cyan-400' },
  fuel:     { label: 'BBM',       icon: Zap,        color: 'text-yellow-400' },
  solar:    { label: 'Solar',     icon: Sun,        color: 'text-emerald-400' },
  nav:      { label: 'Navigasi',  icon: Navigation, color: 'text-indigo-400' },
};

function ResultCard({ label, value, unit, note, color = 'text-arkha-accent' }: any) {
  return (
    <div className="p-5 bg-arkha-bg/30 border border-arkha-border space-y-1">
      <div className="resilient-label">{label}</div>
      <div className={cn("text-2xl font-black tracking-tighter", color)}>{value} <span className="text-sm font-normal text-arkha-muted">{unit}</span></div>
      {note && <p className="text-[9px] text-arkha-muted font-mono">{note}</p>}
    </div>
  );
}

function NumInput({ label, value, onChange, min = 0, step = 1, unit = '' }: any) {
  return (
    <div className="space-y-1">
      <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">{label}{unit && ` (${unit})`}</label>
      <input type="number" value={value} min={min} step={step}
        onChange={e => onChange(parseFloat(e.target.value) || 0)}
        className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-arkha-accent/50 transition-all" />
    </div>
  );
}

/* ── Calories Calculator ── */
function CaloriesCalc() {
  const [people, setPeople] = useState(10);
  const [activity, setActivity] = useState<'rest' | 'light' | 'moderate' | 'heavy'>('moderate');
  const [children, setChildren] = useState(2);
  const [days, setDays] = useState(30);

  const ACTIVITY = { rest: 1800, light: 2200, moderate: 2600, heavy: 3200 };
  const perAdult = ACTIVITY[activity];
  const adults = people - children;
  const dailyKcal = adults * perAdult + children * 1600;
  const totalKcal = dailyKcal * days;
  const riceKg = (totalKcal / 3600).toFixed(1);   // ~3600 kcal/kg beras
  const mreCount = Math.ceil(totalKcal / 1200);    // ~1200 kcal/MRE

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <NumInput label="Jumlah orang" value={people} onChange={setPeople} min={1} />
        <NumInput label="Anak-anak (< 12th)" value={children} onChange={setChildren} min={0} />
        <NumInput label="Durasi (hari)" value={days} onChange={setDays} min={1} />
        <div className="space-y-1">
          <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Level Aktivitas</label>
          <select value={activity} onChange={e => setActivity(e.target.value as any)}
            className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-arkha-accent/50">
            <option value="rest">Istirahat total (1800 kcal)</option>
            <option value="light">Ringan (2200 kcal)</option>
            <option value="moderate">Sedang (2600 kcal)</option>
            <option value="heavy">Berat (3200 kcal)</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <ResultCard label="Kebutuhan harian" value={dailyKcal.toLocaleString()} unit="kcal/hari" color="text-orange-400" />
        <ResultCard label="Total kebutuhan" value={(totalKcal/1000).toFixed(0)} unit="ribu kcal" color="text-orange-400" />
        <ResultCard label="Setara beras" value={riceKg} unit="kg" note="1 kg beras ≈ 3600 kcal" color="text-yellow-400" />
        <ResultCard label="Setara MRE" value={mreCount.toLocaleString()} unit="paket" note="1 MRE ≈ 1200 kcal" color="text-yellow-400" />
      </div>
    </div>
  );
}

/* ── Water Calculator ── */
function WaterCalc() {
  const [people, setPeople] = useState(10);
  const [days, setDays] = useState(30);
  const [temp, setTemp] = useState<'normal' | 'hot' | 'crisis'>('normal');
  const [hasSanitation, setHasSanitation] = useState(true);

  const DRINK = { normal: 2.5, hot: 4, crisis: 1.5 };
  const drinkPerPerson = DRINK[temp];
  const sanitationPerPerson = hasSanitation ? 10 : 3;
  const cookPerPerson = 2;
  const dailyTotal = people * (drinkPerPerson + sanitationPerPerson + cookPerPerson);
  const totalLiters = dailyTotal * days;
  const drums200L = Math.ceil(totalLiters / 200);
  const jerrycan20L = Math.ceil(totalLiters / 20);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <NumInput label="Jumlah orang" value={people} onChange={setPeople} min={1} />
        <NumInput label="Durasi (hari)" value={days} onChange={setDays} min={1} />
        <div className="space-y-1">
          <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Kondisi suhu</label>
          <select value={temp} onChange={e => setTemp(e.target.value as any)}
            className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-arkha-accent/50">
            <option value="normal">Normal (2.5L/org/hari)</option>
            <option value="hot">Panas ekstrem (4L/org/hari)</option>
            <option value="crisis">Krisis minimum (1.5L/org/hari)</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Sanitasi tersedia?</label>
          <select value={hasSanitation ? 'yes' : 'no'} onChange={e => setHasSanitation(e.target.value === 'yes')}
            className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-arkha-accent/50">
            <option value="yes">Ya (+10L/org sanitasi)</option>
            <option value="no">Tidak (minimal 3L)</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <ResultCard label="Kebutuhan harian" value={dailyTotal.toFixed(0)} unit="L/hari" color="text-cyan-400" />
        <ResultCard label="Total kebutuhan" value={totalLiters.toLocaleString()} unit="Liter" color="text-cyan-400" />
        <ResultCard label="Drum 200L" value={drums200L} unit="drum" note="Untuk kapasitas penyimpanan" color="text-blue-400" />
        <ResultCard label="Jerrycan 20L" value={jerrycan20L} unit="jerigen" note="Alternatif portabel" color="text-blue-400" />
      </div>
    </div>
  );
}

/* ── Fuel Calculator ── */
function FuelCalc() {
  const [genKva, setGenKva] = useState(3);
  const [hoursPerDay, setHoursPerDay] = useState(6);
  const [days, setDays] = useState(30);
  const [vehicles, setVehicles] = useState(2);
  const [kmPerDay, setKmPerDay] = useState(50);
  const [kmPerLiter, setKmPerLiter] = useState(12);

  const genLiterPerHour = genKva * 0.35;
  const genTotal = genLiterPerHour * hoursPerDay * days;
  const vehicleTotal = (vehicles * kmPerDay * days) / kmPerLiter;
  const total = genTotal + vehicleTotal;

  return (
    <div className="space-y-6">
      <div className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Generator</div>
      <div className="grid grid-cols-2 gap-4">
        <NumInput label="Kapasitas generator" value={genKva} onChange={setGenKva} min={0} step={0.5} unit="kVA" />
        <NumInput label="Jam operasi per hari" value={hoursPerDay} onChange={setHoursPerDay} min={0} max={24} unit="jam" />
      </div>
      <div className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Kendaraan</div>
      <div className="grid grid-cols-3 gap-4">
        <NumInput label="Jumlah kendaraan" value={vehicles} onChange={setVehicles} min={0} />
        <NumInput label="KM per hari" value={kmPerDay} onChange={setKmPerDay} min={0} />
        <NumInput label="KM per liter" value={kmPerLiter} onChange={setKmPerLiter} min={1} step={0.5} />
      </div>
      <NumInput label="Durasi (hari)" value={days} onChange={setDays} min={1} />
      <div className="grid grid-cols-3 gap-4">
        <ResultCard label="Generator" value={genTotal.toFixed(0)} unit="L" color="text-yellow-400" />
        <ResultCard label="Kendaraan" value={vehicleTotal.toFixed(0)} unit="L" color="text-yellow-400" />
        <ResultCard label="TOTAL" value={total.toFixed(0)} unit="L" color="text-orange-400" />
      </div>
    </div>
  );
}

/* ── Solar Calculator ── */
function SolarCalc() {
  const [panelWatt, setPanelWatt] = useState(400);
  const [panels, setPanels] = useState(4);
  const [sunHours, setSunHours] = useState(5);
  const [loads, setLoads] = useState([
    { name: 'Lampu LED', watt: 60, hours: 8 },
    { name: 'Laptop', watt: 65, hours: 6 },
    { name: 'Pompa air', watt: 200, hours: 2 },
    { name: 'Radio HF', watt: 100, hours: 4 },
  ]);

  const solarDaily = panelWatt * panels * sunHours * 0.75;
  const loadDaily = loads.reduce((a, l) => a + l.watt * l.hours, 0);
  const surplus = solarDaily - loadDaily;
  const batteryNeeded = Math.ceil(loadDaily * 2 / 12 / 100) * 100;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <NumInput label="Watt per panel" value={panelWatt} onChange={setPanelWatt} min={50} step={50} unit="Wp" />
        <NumInput label="Jumlah panel" value={panels} onChange={setPanels} min={1} />
        <NumInput label="Jam matahari" value={sunHours} onChange={setSunHours} min={1} max={12} step={0.5} unit="jam" />
      </div>
      <div className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Beban terpasang</div>
      {loads.map((load, i) => (
        <div key={i} className="grid grid-cols-3 gap-2 items-center">
          <span className="text-xs font-mono text-arkha-muted truncate">{load.name}</span>
          <div className="flex items-center gap-1">
            <input type="number" value={load.watt} min={1}
              onChange={e => setLoads(prev => prev.map((l, j) => j === i ? { ...l, watt: parseInt(e.target.value) || 0 } : l))}
              className="w-full bg-arkha-bg border border-arkha-border p-2 text-xs font-mono focus:outline-none" />
            <span className="text-[9px] text-arkha-muted">W</span>
          </div>
          <div className="flex items-center gap-1">
            <input type="number" value={load.hours} min={0} max={24}
              onChange={e => setLoads(prev => prev.map((l, j) => j === i ? { ...l, hours: parseInt(e.target.value) || 0 } : l))}
              className="w-full bg-arkha-bg border border-arkha-border p-2 text-xs font-mono focus:outline-none" />
            <span className="text-[9px] text-arkha-muted">j</span>
          </div>
        </div>
      ))}
      <div className="grid grid-cols-2 gap-4">
        <ResultCard label="Produksi solar/hari" value={(solarDaily/1000).toFixed(2)} unit="kWh" color="text-emerald-400" />
        <ResultCard label="Konsumsi/hari" value={(loadDaily/1000).toFixed(2)} unit="kWh" color="text-orange-400" />
        <ResultCard label={surplus >= 0 ? 'Surplus' : 'Defisit'} value={Math.abs(surplus/1000).toFixed(2)} unit="kWh"
          color={surplus >= 0 ? 'text-emerald-400' : 'text-red-400'}
          note={surplus >= 0 ? 'Sistem mencukupi' : 'Perlu tambah panel atau kurangi beban'} />
        <ResultCard label="Baterai disarankan" value={batteryNeeded} unit="Ah @ 12V"
          note="2 hari otonomi tanpa matahari" color="text-blue-400" />
      </div>
    </div>
  );
}

/* ── Navigation Calculator ── */
function NavCalc() {
  const [lat1, setLat1] = useState(-6.2088);
  const [lng1, setLng1] = useState(106.8456);
  const [lat2, setLat2] = useState(-6.9175);
  const [lng2, setLng2] = useState(107.6191);
  const [speed, setSpeed] = useState(5);

  const toRad = (d: number) => d * Math.PI / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng/2)**2;
  const dist = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  const y = Math.sin(toRad(lng2-lng1)) * Math.cos(toRad(lat2));
  const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) - Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2-lng1));
  const bearing = ((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360;
  const hours = dist / speed;
  const hh = Math.floor(hours);
  const mm = Math.round((hours - hh) * 60);

  const dirs = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
  const compassDir = dirs[Math.round(bearing / 45) % 8];

  return (
    <div className="space-y-6">
      <div className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Titik Asal</div>
      <div className="grid grid-cols-2 gap-4">
        <NumInput label="Latitude" value={lat1} onChange={setLat1} step={0.0001} />
        <NumInput label="Longitude" value={lng1} onChange={setLng1} step={0.0001} />
      </div>
      <div className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Titik Tujuan</div>
      <div className="grid grid-cols-2 gap-4">
        <NumInput label="Latitude" value={lat2} onChange={setLat2} step={0.0001} />
        <NumInput label="Longitude" value={lng2} onChange={setLng2} step={0.0001} />
      </div>
      <NumInput label="Kecepatan" value={speed} onChange={setSpeed} min={1} unit="km/j" />
      <div className="grid grid-cols-2 gap-4">
        <ResultCard label="Jarak lurus" value={dist.toFixed(2)} unit="km" color="text-indigo-400" />
        <ResultCard label="Bearing" value={`${bearing.toFixed(1)}° ${compassDir}`} unit="" color="text-indigo-400" note="Arah kompas dari utara" />
        <ResultCard label="Estimasi waktu" value={`${hh}j ${mm}m`} unit="" color="text-purple-400" note={`Pada ${speed} km/jam`} />
        <ResultCard label="Jarak tempuh" value={(dist * 1.3).toFixed(1)} unit="km" color="text-purple-400" note="Estimasi jalur darat (+30%)" />
      </div>
      <div className="p-4 bg-arkha-bg/20 border border-arkha-border text-[9px] font-mono text-arkha-muted space-y-1">
        <div>Formula: Haversine (geodesik bola bumi)</div>
        <div>Bearing dihitung dari Utara, searah jarum jam</div>
        <div>Jarak darat = estimasi, tambah 20-40% untuk medan berbukit</div>
      </div>
    </div>
  );
}

export default function CalcModule() {
  const [tab, setTab] = useState<Tab>('calories');

  return (
    <div className="space-y-8 pb-12">
      {/* Tab bar */}
      <div className="flex gap-2 flex-wrap">
        {(Object.entries(TAB_CONFIG) as [Tab, any][]).map(([key, cfg]) => {
          const Icon = cfg.icon;
          return (
            <button key={key} onClick={() => setTab(key)}
              className={cn("px-5 py-3 border text-[9px] font-black uppercase tracking-widest flex items-center gap-2 transition-all",
                tab === key ? "bg-arkha-accent text-arkha-bg border-arkha-accent" : "border-arkha-border text-arkha-muted hover:text-arkha-ink hover:border-arkha-accent/30")}>
              <Icon className="w-3.5 h-3.5" />
              {cfg.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }}
        className="p-8 resilient-card">
        <div className="flex items-center gap-3 mb-8">
          {React.createElement(TAB_CONFIG[tab].icon, { className: cn("w-5 h-5", TAB_CONFIG[tab].color) })}
          <h3 className={cn("text-[10px] font-black uppercase tracking-[0.2em]", TAB_CONFIG[tab].color)}>
            Kalkulator {TAB_CONFIG[tab].label}
          </h3>
          <span className="ml-auto text-[8px] font-black text-arkha-muted uppercase tracking-widest px-2 py-0.5 border border-arkha-border">100% OFFLINE</span>
        </div>
        {tab === 'calories' && <CaloriesCalc />}
        {tab === 'water'    && <WaterCalc />}
        {tab === 'fuel'     && <FuelCalc />}
        {tab === 'solar'    && <SolarCalc />}
        {tab === 'nav'      && <NavCalc />}
      </motion.div>
    </div>
  );
}
