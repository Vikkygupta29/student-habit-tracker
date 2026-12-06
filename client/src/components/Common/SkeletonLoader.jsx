import React from "react";

export const SkeletonLoader = ({ className = "h-6 w-full" }) => {
  return (
    <div
      className={`animate-pulse bg-slate-200 dark:bg-slate-800/80 rounded-md ${className}`}
    />
  );
};

export const KpiCardSkeleton = () => (
  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
    <div className="flex justify-between items-center">
      <SkeletonLoader className="h-4 w-28" />
      <SkeletonLoader className="h-8 w-8 rounded-lg" />
    </div>
    <SkeletonLoader className="h-9 w-20" />
    <SkeletonLoader className="h-4 w-36" />
  </div>
);

export default SkeletonLoader;
