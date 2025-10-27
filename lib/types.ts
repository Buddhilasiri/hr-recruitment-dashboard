// Supabase database types
export interface Job {
  job_id: string
  job_title: string
  total_files: number
  processed_files: number
  status: string
}

export interface Candidate {
  id: string
  job_id: string
  name: string
  email: string
  score: number
  status: "Processed" | "Pending"
  avatar?: string
}

// Database response types
export interface JobResponse {
  data: Job | null
  error: any
}

export interface CandidatesResponse {
  data: Candidate[] | null
  error: any
}
