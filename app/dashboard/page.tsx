"use client"

import { useState, useMemo, useEffect, useCallback, memo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { ArrowLeft, Mail, CheckCircle, Clock, RefreshCw, XCircle } from "lucide-react"
import { SupabaseService } from "@/lib/supabase-service"
import type { Job, Candidate } from "@/lib/types"

const Dashboard = memo(function Dashboard() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const jobId = searchParams.get("jobId") || "Unknown"

  const [scoreFilter, setScoreFilter] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCandidates, setSelectedCandidates] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(new Date())
  
  // Supabase data state
  const [job, setJob] = useState<Job | null>(null)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [error, setError] = useState<string | null>(null)

  // Dialog state
  const [isRejectionDialogOpen, setIsRejectionDialogOpen] = useState(false)
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false)
  const [rejectionMessage, setRejectionMessage] = useState("")
  const [inviteMessage, setInviteMessage] = useState("")
  const [isSendingRejection, setIsSendingRejection] = useState(false)
  const [isSendingInvite, setIsSendingInvite] = useState(false)

  // Fetch data from Supabase
  const fetchData = useCallback(async () => {
    if (!jobId || jobId === "Unknown") {
      setError("Invalid job ID")
      setIsLoading(false)
      return
    }

    try {
      // Fetch job and candidates data in parallel
      const [jobResponse, candidatesResponse] = await Promise.all([
        SupabaseService.getJob(jobId),
        SupabaseService.getCandidates(jobId)
      ])

      if (jobResponse.error) {
        console.error("Error fetching job:", jobResponse.error)
        setError("Failed to fetch job data")
      } else {
        setJob(jobResponse.data)
      }

      if (candidatesResponse.error) {
        console.error("Error fetching candidates:", candidatesResponse.error)
        setError("Failed to fetch candidates data")
      } else {
        console.log("Setting candidates in dashboard:", candidatesResponse.data?.map(c => ({ name: c.name, status: c.status })))
        setCandidates(candidatesResponse.data || [])
      }

      setLastUpdated(new Date())
      setIsLoading(false)
    } catch (err) {
      console.error("Error fetching data:", err)
      setError("Failed to fetch data")
      setIsLoading(false)
    }
  }, [jobId])

  useEffect(() => {
    // Initial data fetch
    fetchData()

    // Poll for updates every 5 seconds
    const pollInterval = setInterval(fetchData, 5000)

    return () => {
      clearInterval(pollInterval)
    }
  }, [fetchData])

  // Calculate progress from real data
  const totalCount = job?.total_files || 0
  const processedCount = job?.processed_files || 0
  const progressPercent = totalCount > 0 ? (processedCount / totalCount) * 100 : 0
  const isProcessingComplete = totalCount > 0 && processedCount >= totalCount

  // Filter candidates based on score and search
  const filteredCandidates = useMemo(() => {
    return candidates.filter((candidate) => {
      const matchesScore =
        scoreFilter === "all" ||
        (scoreFilter === "90" && candidate.score >= 90) ||
        (scoreFilter === "75" && candidate.score >= 75) ||
        (scoreFilter === "60" && candidate.score >= 60)

      const matchesSearch =
        candidate.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        candidate.email.toLowerCase().includes(searchQuery.toLowerCase())

      return matchesScore && matchesSearch
    })
  }, [candidates, scoreFilter, searchQuery])

  const handleSelectCandidate = useCallback((id: string) => {
    setSelectedCandidates((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]))
  }, [])

  const handleSelectAll = useCallback(() => {
    if (selectedCandidates.length === filteredCandidates.length) {
      setSelectedCandidates([])
    } else {
      setSelectedCandidates(filteredCandidates.map((c) => c.id))
    }
  }, [selectedCandidates.length, filteredCandidates])

  const handleSendRejections = useCallback(() => {
    if (selectedCandidates.length === 0) return
    setIsRejectionDialogOpen(true)
  }, [selectedCandidates.length])

  const handleSendInvites = useCallback(() => {
    if (selectedCandidates.length === 0) return
    setIsInviteDialogOpen(true)
  }, [selectedCandidates.length])

  const handleConfirmRejection = useCallback(async () => {
    if (!rejectionMessage.trim()) {
      toast({
        title: "Error",
        description: "Please enter a rejection message.",
        variant: "destructive",
      })
      return
    }

    setIsSendingRejection(true)
    try {
      // Get selected candidate details
      const selectedCandidatesData = candidates.filter(c => selectedCandidates.includes(c.id))
      
      const response = await fetch("https://n8n.biot-innovations.com/webhook-test/rejectionMail", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          candidates: selectedCandidatesData,
          message: rejectionMessage,
          jobTitle: job?.job_title || "Unknown"
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to send rejection emails")
      }

      toast({
        title: "Rejection emails sent",
        description: `Sent rejection emails to ${selectedCandidates.length} candidate(s).`,
      })
      
      setIsRejectionDialogOpen(false)
      setRejectionMessage("")
      setSelectedCandidates([])
    } catch (error) {
      console.error("Error sending rejection emails:", error)
      toast({
        title: "Error",
        description: "Failed to send rejection emails. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSendingRejection(false)
    }
  }, [rejectionMessage, selectedCandidates, candidates, job, toast])

  const handleConfirmInvite = useCallback(async () => {
    if (!inviteMessage.trim()) {
      toast({
        title: "Error",
        description: "Please enter an invitation message.",
        variant: "destructive",
      })
      return
    }

    setIsSendingInvite(true)
    try {
      // Get selected candidate details
      const selectedCandidatesData = candidates.filter(c => selectedCandidates.includes(c.id))
      
      const response = await fetch("https://n8n.biot-innovations.com/webhook-test/interviewSceduleMail", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          candidates: selectedCandidatesData,
          message: inviteMessage,
          jobTitle: job?.job_title || "Unknown"
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to send interview invites")
      }

      toast({
        title: "Interview invites sent",
        description: `Sent interview invites to ${selectedCandidates.length} candidate(s).`,
      })
      
      setIsInviteDialogOpen(false)
      setInviteMessage("")
      setSelectedCandidates([])
    } catch (error) {
      console.error("Error sending interview invites:", error)
      toast({
        title: "Error",
        description: "Failed to send interview invites. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSendingInvite(false)
    }
  }, [inviteMessage, selectedCandidates, candidates, job, toast])

  const getScoreBadgeColor = useCallback((score: number) => {
    if (score >= 75) return "bg-emerald-900 text-emerald-200 border border-emerald-700"
    if (score >= 60) return "bg-amber-900 text-amber-200 border border-amber-700"
    return "bg-rose-900 text-rose-200 border border-rose-700"
  }, [])

  return (
    <main className="min-h-screen bg-slate-950 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-100">
              {isLoading ? (
                <Skeleton className="h-8 w-64 bg-slate-800" />
              ) : (
                job?.job_title || "Job Title"
              )}
            </h1>
            <p className="text-slate-400 mt-1">Job ID: {jobId}</p>
          </div>
          <Button
            variant="outline"
            onClick={() => router.push("/")}
            className="flex items-center gap-2 border-slate-700 text-slate-300 hover:bg-slate-900 hover:text-slate-100"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Jobs
          </Button>
        </div>

        <Card className="border-slate-800 bg-slate-900">
          <CardHeader>
            <CardTitle className="text-slate-100">Processing Status</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center gap-8">
                <Skeleton className="w-24 h-24 rounded-full bg-slate-800" />
                <div className="space-y-3 flex-1">
                  <Skeleton className="h-8 w-48 bg-slate-800" />
                  <Skeleton className="h-4 w-64 bg-slate-800" />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-8">
                <div className="flex-shrink-0">
                  <div className="relative w-24 h-24">
                    <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="45" fill="none" stroke="#1e293b" strokeWidth="8" />
                      <circle
                        cx="50"
                        cy="50"
                        r="45"
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="8"
                        strokeDasharray={`${2 * Math.PI * 45}`}
                        strokeDashoffset={`${2 * Math.PI * 45 * (1 - progressPercent / 100)}`}
                        strokeLinecap="round"
                        style={{ transition: "stroke-dashoffset 0.5s ease" }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-bold text-slate-100">{progressPercent.toFixed(0)}%</span>
                    </div>
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-2xl font-bold text-slate-100">
                    {processedCount}/{totalCount} CVs processed
                  </p>
                  <p className="text-slate-400 mt-2">
                    {isProcessingComplete ? (
                      <span className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                        Processing complete!
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 text-emerald-500 animate-spin" />
                        Processing CVs... {progressPercent.toFixed(0)}% complete
                      </span>
                    )}
                  </p>
                  <p className="text-slate-500 text-sm mt-2">Last updated: {lastUpdated.toLocaleTimeString()}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Error State */}
        {error && (
          <Card className="border-red-800 bg-red-950">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 text-red-400">
                <RefreshCw className="w-5 h-5" />
                <div>
                  <p className="font-medium">Error loading data</p>
                  <p className="text-sm text-red-300">{error}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchData}
                  className="ml-auto border-red-700 text-red-400 hover:bg-red-900"
                >
                  Retry
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="border-slate-800 bg-slate-900">
          <CardHeader>
            <CardTitle className="text-slate-100">Candidates</CardTitle>
            <CardDescription className="text-slate-400">Filter and manage candidate applications</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="flex-1">
                <label className="block text-sm font-medium text-slate-300 mb-2">Score Filter</label>
                <Select value={scoreFilter} onValueChange={setScoreFilter}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-slate-100">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="all" className="text-slate-100">
                      Show all candidates
                    </SelectItem>
                    <SelectItem value="90" className="text-slate-100">
                      Score ≥ 90%
                    </SelectItem>
                    <SelectItem value="75" className="text-slate-100">
                      Score ≥ 75%
                    </SelectItem>
                    <SelectItem value="60" className="text-slate-100">
                      Score ≥ 60%
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-slate-300 mb-2">Search</label>
                <Input
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="text-left py-3 px-4">
                      <Checkbox
                        checked={
                          selectedCandidates.length === filteredCandidates.length && filteredCandidates.length > 0
                        }
                        onCheckedChange={handleSelectAll}
                      />
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-300">Name</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-300">Email</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-300">Score</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-300">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    // Skeleton loading rows
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-slate-800">
                        <td className="py-3 px-4">
                          <Skeleton className="w-4 h-4 bg-slate-800" />
                        </td>
                        <td className="py-3 px-4">
                          <Skeleton className="h-4 w-24 bg-slate-800" />
                        </td>
                        <td className="py-3 px-4">
                          <Skeleton className="h-4 w-32 bg-slate-800" />
                        </td>
                        <td className="py-3 px-4">
                          <Skeleton className="h-6 w-16 bg-slate-800" />
                        </td>
                        <td className="py-3 px-4">
                          <Skeleton className="h-4 w-20 bg-slate-800" />
                        </td>
                      </tr>
                    ))
                  ) : filteredCandidates.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 px-4 text-center">
                        <p className="text-slate-400">
                          {candidates.length === 0 
                            ? "No candidates yet. CVs are being processed..." 
                            : "No candidates match your current filters."}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredCandidates.map((candidate) => (
                      <tr
                        key={candidate.id}
                        className="border-b border-slate-800 hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <Checkbox
                            checked={selectedCandidates.includes(candidate.id)}
                            onCheckedChange={() => handleSelectCandidate(candidate.id)}
                          />
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-medium text-slate-100">{candidate.name}</span>
                        </td>
                        <td className="py-3 px-4 text-slate-400">{candidate.email}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-medium ${getScoreBadgeColor(candidate.score)}`}
                          >
                            {candidate.score}%
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            {(() => {
                              // Debug log for each candidate
                              console.log(`Candidate ${candidate.name}: status = "${candidate.status}" (type: ${typeof candidate.status})`)
                              const isProcessed = candidate.status?.toLowerCase().trim() === "processed"
                              return isProcessed
                            })() ? (
                              <>
                                <CheckCircle className="w-4 h-4 text-emerald-500" />
                                <span className="text-emerald-400 text-sm font-medium">Processed</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-4 h-4 text-amber-500" />
                                <span className="text-amber-400 text-sm font-medium">Pending</span>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex gap-3 mt-6">
              <Button
                variant="outline"
                onClick={handleSendRejections}
                disabled={selectedCandidates.length === 0}
                className="border-rose-700 text-rose-400 hover:bg-rose-950 hover:text-rose-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 bg-transparent"
              >
                <Mail className="w-4 h-4" />
                Send Rejection Emails
              </Button>
              <Button
                onClick={handleSendInvites}
                disabled={selectedCandidates.length === 0}
                className="bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Mail className="w-4 h-4" />
                Send Interview Invites
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Rejection Dialog */}
        <Dialog open={isRejectionDialogOpen} onOpenChange={setIsRejectionDialogOpen}>
          <DialogContent className="sm:max-w-[500px] border-rose-800">
            <DialogHeader>
              <DialogTitle className="text-rose-400 flex items-center gap-2">
                <XCircle className="w-5 h-5" />
                Send Rejection Emails
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Enter your rejection message for {selectedCandidates.length} candidate(s).
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label htmlFor="rejection-message" className="text-sm font-medium text-slate-300">
                  Rejection Message
                </label>
                <textarea
                  id="rejection-message"
                  rows={6}
                  placeholder="Enter your rejection message here..."
                  value={rejectionMessage}
                  onChange={(e) => setRejectionMessage(e.target.value)}
                  className="w-full rounded-lg border border-rose-700 bg-slate-800 px-3 py-2 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsRejectionDialogOpen(false)}
                disabled={isSendingRejection}
                className="border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmRejection}
                disabled={isSendingRejection || !rejectionMessage.trim()}
                className="bg-rose-600 hover:bg-rose-700 text-white"
              >
                {isSendingRejection ? "Sending..." : "Send"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Invite Dialog */}
        <Dialog open={isInviteDialogOpen} onOpenChange={setIsInviteDialogOpen}>
          <DialogContent className="sm:max-w-[500px] border-emerald-800">
            <DialogHeader>
              <DialogTitle className="text-emerald-400 flex items-center gap-2">
                <Mail className="w-5 h-5" />
                Send Interview Invites
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Enter your invitation message for {selectedCandidates.length} candidate(s).
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label htmlFor="invite-message" className="text-sm font-medium text-slate-300">
                  Invitation Message
                </label>
                <textarea
                  id="invite-message"
                  rows={6}
                  placeholder="Enter your interview invitation message here..."
                  value={inviteMessage}
                  onChange={(e) => setInviteMessage(e.target.value)}
                  className="w-full rounded-lg border border-emerald-700 bg-slate-800 px-3 py-2 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsInviteDialogOpen(false)}
                disabled={isSendingInvite}
                className="border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmInvite}
                disabled={isSendingInvite || !inviteMessage.trim()}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {isSendingInvite ? "Sending..." : "Send"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </main>
  )
})

export default Dashboard
