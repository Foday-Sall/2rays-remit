import { Label, Pie, PieChart } from 'recharts';
import { ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { ChartTooltipContent } from '@/components/ui/chartTooltip';

export type Slice = { key: string; label: string; value: number; shown: string; fill: string };
export type DonutProps = { slices: Slice[]; total: string; under: string; about: string };

export default function DonutChart({ slices, total, under, about }: DonutProps) {
  return (
    <figure aria-label={about}>
      <ChartContainer config={{ value: { label: under } }} className="mx-auto aspect-square w-full max-w-[230px]">
        <PieChart accessibilityLayer>
          <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel formatter={(_v, _n, item) => <b>{item.payload.label}: {item.payload.shown}</b>} />} />
          <Pie data={slices} dataKey="value" nameKey="label" innerRadius="70%" outerRadius="98%" paddingAngle={slices.length > 1 ? 2 : 0} cornerRadius={6} strokeWidth={0} animationDuration={500}>
            <Label content={({ viewBox }) => {
              if (!viewBox || !('cx' in viewBox)) return null;
              return (
                <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                  <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) - 6} className="fill-foreground text-2xl font-semibold">{total}</tspan>
                  <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 18} className="fill-muted-foreground text-xs">{under}</tspan>
                </text>
              );
            }} />
          </Pie>
        </PieChart>
      </ChartContainer>
    </figure>
  );
}
