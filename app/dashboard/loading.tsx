import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function Loading() {
  return (
    <main className="min-h-screen bg-slate-950 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header skeleton */}
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-64 bg-slate-800" />
          <Skeleton className="h-10 w-32 bg-slate-800" />
        </div>

        {/* Progress card skeleton */}
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader>
            <Skeleton className="h-6 w-48 bg-slate-800" />
            <Skeleton className="h-4 w-64 bg-slate-800" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-4 w-full bg-slate-800" />
            <Skeleton className="h-2 w-full bg-slate-800" />
            <div className="flex justify-between">
              <Skeleton className="h-4 w-20 bg-slate-800" />
              <Skeleton className="h-4 w-16 bg-slate-800" />
            </div>
          </CardContent>
        </Card>

        {/* Candidates card skeleton */}
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader>
            <Skeleton className="h-6 w-32 bg-slate-800" />
            <Skeleton className="h-4 w-48 bg-slate-800" />
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Filter controls skeleton */}
            <div className="flex flex-col md:flex-row gap-4">
              <Skeleton className="h-10 w-full bg-slate-800" />
              <Skeleton className="h-10 w-full bg-slate-800" />
            </div>

            {/* Table skeleton */}
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center space-x-4 p-4 bg-slate-800/50 rounded-lg">
                  <Skeleton className="h-4 w-4 bg-slate-700" />
                  <Skeleton className="h-10 w-10 rounded-full bg-slate-700" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32 bg-slate-700" />
                    <Skeleton className="h-3 w-48 bg-slate-700" />
                  </div>
                  <Skeleton className="h-6 w-16 bg-slate-700" />
                  <Skeleton className="h-6 w-20 bg-slate-700" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
