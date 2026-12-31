import { Bar, BarChart as Chart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { Nothing } from './Empty';

export type BarData = { label: string; value: number; tip: string };
export type BarsProps = { data: BarData[]; format: (v: number) => string; about: string; height?: number };

const Tip = ({ active, payload }: { active?: boolean; payload?: { payload: BarData }[] }) => (active && payload?.length ? <div className="rounded-xl bg-primary px-3 py-1.5 text-[13px] font-semibold text-white">{payload[0].payload.tip}</div> : null);

// The last bar is the newest, so it is drawn darker.
export default function BarChart({ data, format, about, height = 262 }: BarsProps) {
  if (!data.some((d) => d.value > 0)) return <Nothing />;
  return (
    <figure aria-label={about} className="mt-4">
      <ChartContainer config={{ value: { color: 'var(--brand)' } }} className="aspect-auto w-full" style={{ height }}>
        <Chart data={data} margin={{ left: 0, right: 0, top: 8 }} accessibilityLayer>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={12} />
          <YAxis width={52} tickLine={false} axisLine={false} tickFormatter={format} allowDecimals={false} />
          <ChartTooltip cursor={false} content={<Tip />} />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={28} animationDuration={450}>
            {data.map((d, i) => <Cell key={d.label} fill={i === data.length - 1 ? 'var(--brand)' : 'var(--brand-soft)'} />)}
          </Bar>
        </Chart>
      </ChartContainer>
    </figure>
  );
}
