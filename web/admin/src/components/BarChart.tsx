import { Bar, BarChart as Chart, CartesianGrid, Cell, LabelList, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { ChartTooltipContent } from '@/components/ui/chartTooltip';
import { Nothing } from './EmptyState';

export type BarData = { label: string; value: number; tip: string };
export type BarsProps = { data: BarData[]; format: (v: number) => string; about: string; height?: number };

// The last bar is the newest, so it is drawn darker.
export default function BarChart({ data, format, about, height = 262 }: BarsProps) {
  if (!data.some((d) => d.value > 0)) return <Nothing />;
  return (
    <figure aria-label={about}>
      <ChartContainer config={{ value: { color: 'var(--brand)' } }} className="aspect-auto w-full" style={{ height }}>
        <Chart data={data} margin={{ left: 0, right: 10, top: 26 }} accessibilityLayer>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={12} />
          <YAxis width={52} tickLine={false} axisLine={false} tickFormatter={format} allowDecimals={false} />
          <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel formatter={(_value, _name, item) => <b>{item.payload.tip}</b>} />} />
          <Bar dataKey="value" radius={10} maxBarSize={36} animationDuration={500}>
            <LabelList dataKey="value" position="top" offset={8} content={({ x, y, width, value, index }) => (index === data.length - 1 && value ? <text x={Number(x) + Number(width) / 2} y={Number(y) - 8} textAnchor="middle" className="fill-foreground text-xs font-semibold">{format(Number(value))}</text> : null)} />
            {data.map((d, i) => <Cell key={d.label} fill={i === data.length - 1 ? 'var(--brand)' : 'var(--brand-soft)'} />)}
          </Bar>
        </Chart>
      </ChartContainer>
    </figure>
  );
}
