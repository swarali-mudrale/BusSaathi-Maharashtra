import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { motion } from 'motion/react';
import { gsap } from 'gsap';
import { Activity, BusFront, Clock3, MapPin, RefreshCw } from 'lucide-react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

type Bus = { id:number; no:string; from:string; to:string; late:number; eta:number; p:number; broke?:boolean };
type State = { cities: Record<string, [number, number]>; buses: Bus[]; routes: [string,string,number][]; spares:number };
type Analytics = { total_buses:number; active_buses:number; delayed_buses:number; breakdowns:number; bookings:number; average_delay:number };

const getState = async () => (await axios.get<State>('/api/state')).data;
const getAnalytics = async () => (await axios.get<Analytics>('/api/analytics')).data;

export default function App() {
  const heading = useRef<HTMLDivElement>(null);
  const state = useQuery({queryKey:['bus-state'], queryFn:getState, refetchInterval:5000});
  const analytics = useQuery({queryKey:['analytics'], queryFn:getAnalytics, refetchInterval:10000});
  useEffect(() => { if (heading.current) gsap.fromTo(heading.current, {y:14,opacity:0}, {y:0,opacity:1,duration:.65,ease:'power2.out'}); }, []);

  const buses = state.data?.buses ?? [];
  const cities = state.data?.cities ?? {};
  const metrics = analytics.data;
  const cards = [
    {label:'Buses monitored', value:metrics?.total_buses ?? buses.length, icon:BusFront},
    {label:'Active buses', value:metrics?.active_buses ?? '—', icon:Activity},
    {label:'Delayed buses', value:metrics?.delayed_buses ?? '—', icon:Clock3},
    {label:'Saved demo bookings', value:metrics?.bookings ?? '—', icon:MapPin}
  ];

  return <main className="min-h-screen px-4 py-8 md:px-8">
    <div className="mx-auto max-w-7xl space-y-7">
      <header ref={heading} className="flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-sm font-semibold uppercase tracking-[.25em] text-saathi-gold">Maharashtra transport intelligence</p><h1 className="mt-2 text-3xl font-bold md:text-4xl">BusSaathi <span className="text-saathi-gold">महाराष्ट्र</span></h1><p className="mt-2 text-white/65">Modern React frontend starter connected to the Flask demo API.</p></div>
        <button className="action" onClick={() => {state.refetch();analytics.refetch();}}><RefreshCw size={16}/> Refresh data</button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card,index) => {const Icon=card.icon; return <motion.article key={card.label} initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{delay:index*.07}} className="panel">
          <div className="flex items-center justify-between text-white/65"><span>{card.label}</span><Icon size={19}/></div><p className="mt-4 text-3xl font-bold text-saathi-gold">{card.value}</p>
        </motion.article>;})}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.25fr_.75fr]">
        <article className="panel min-h-[420px]">
          <div className="mb-4 flex items-center justify-between"><div><h2 className="text-xl font-semibold">Maharashtra bus network</h2><p className="text-sm text-white/55">Simulated markers · approximate town coordinates</p></div><span className="pill">Demo map</span></div>
          {state.isLoading ? <p>Loading map data…</p> : <MapContainer center={[19.3,76.3]} zoom={6} scrollWheelZoom={false} className="h-[330px] rounded-xl">
            <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {Object.entries(cities).map(([name,coords]) => <CircleMarker key={name} center={[coords[1],coords[0]]} radius={4}><Popup>{name}</Popup></CircleMarker>)}
            {buses.map(bus => {const a=cities[bus.from],b=cities[bus.to]; if(!a||!b)return null; const pos:[number,number]=[a[1]+(b[1]-a[1])*bus.p,a[0]+(b[0]-a[0])*bus.p]; return <CircleMarker key={bus.id} center={pos} radius={8} pathOptions={{color:bus.late>=25?'#f77f00':'#06a77d'}}><Popup><b>{bus.no}</b><br/>{bus.from} → {bus.to}<br/>{bus.late} min estimated delay</Popup></CircleMarker>;})}
          </MapContainer>}
        </article>
        <article className="panel"><h2 className="text-xl font-semibold">Delay overview</h2><p className="mb-3 text-sm text-white/55">Top 10 simulated services</p><div className="h-[350px]">
          <ResponsiveContainer width="100%" height="100%"><BarChart data={[...buses].sort((a,b)=>b.late-a.late).slice(0,10)} layout="vertical" margin={{left:8,right:16}}><CartesianGrid strokeDasharray="3 3" stroke="#ffffff1c"/><XAxis type="number" stroke="#aaa"/><YAxis type="category" dataKey="no" width={105} stroke="#aaa"/><Tooltip contentStyle={{background:'#1e1a47',border:'1px solid #ffffff30',borderRadius:10}}/><Bar dataKey="late" name="Delay (min)" fill="#ffd166" radius={[0,6,6,0]}/></BarChart></ResponsiveContainer>
        </div></article>
      </section>

      <section className="panel"><h2 className="mb-4 text-xl font-semibold">Current services</h2><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-white/55"><tr><th className="py-2">Bus</th><th>Route</th><th>Status</th><th>ETA</th><th>Delay</th></tr></thead><tbody>{buses.slice(0,20).map(bus=><tr key={bus.id} className="border-t border-white/10"><td className="py-3 font-semibold">{bus.no}</td><td>{bus.from} → {bus.to}</td><td>{bus.broke?'Breakdown':'Running'}</td><td>{bus.eta} min</td><td>{bus.late} min</td></tr>)}</tbody></table></div>{state.isError&&<p className="mt-3 text-amber-300">Could not reach Flask API. Start the backend on port 5000.</p>}</section>
      <footer className="text-sm text-white/45">React + TypeScript · Tailwind CSS · Motion · GSAP · Leaflet · Recharts · Lucide. Real GPS is not connected.</footer>
    </div>
  </main>;
}
