import { Area, AreaChart } from 'recharts';
import { ChartContainer } from '@/components/ui/chart';

export type SparkProps = { values: number[]; dark?: boolean };

export default function SparkChart({ values, dark }: SparkProps) {
  const color = dark ? '#c6ee3a' : 'var(--brand)';
  return (
    <div aria-hidden="true">
      <ChartContainer config={{ value: { color } }} className="aspect-auto h-11 w-full">
        <AreaChart data={values.map((value) => ({ value }))} margin={{ top: 3, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
          <Area dataKey="value" type="linear" stroke={color} strokeWidth={2} fill={color} fillOpacity={0.1} dot={false} animationDuration={450} />
        </AreaChart>
      </ChartContainer>
    </div>
  );
}
