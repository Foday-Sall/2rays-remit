import { lazy, Suspense } from 'react';
import type { SparkProps } from './SparkChart';

const load = () => import('./SparkChart');
load();
const SparkChart = lazy(load);

// A small line of the last 30 days.
export const Spark = (props: SparkProps) => <Suspense fallback={<div className="h-11" />}><SparkChart {...props} /></Suspense>;
