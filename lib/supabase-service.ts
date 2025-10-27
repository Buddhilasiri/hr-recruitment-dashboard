import { supabase } from './supabase'
import type { Job, Candidate, JobResponse, CandidatesResponse } from './types'

export class SupabaseService {
  /**
   * Fetch job data by job_id
   * Optimized with proper error handling and null checks
   */
  static async getJob(jobId: string): Promise<JobResponse> {
    try {
      if (!jobId || jobId === 'Unknown') {
        return { data: null, error: new Error('Invalid job ID') }
      }

      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('job_id', jobId)
        .single()

      if (error) {
        console.error('Supabase error fetching job:', error)
        return { data: null, error }
      }

      return { data, error: null }
    } catch (error) {
      console.error('Exception fetching job:', error)
      return { data: null, error: error instanceof Error ? error : new Error('Unknown error') }
    }
  }

  /**
   * Fetch candidates by job_id
   * Optimized with proper error handling and null checks
   */
  static async getCandidates(jobId: string): Promise<CandidatesResponse> {
    try {
      if (!jobId || jobId === 'Unknown') {
        return { data: [], error: new Error('Invalid job ID') }
      }

      const { data, error } = await supabase
        .from('candidates')
        .select('*')
        .eq('job_id', jobId)
        .order('score', { ascending: false })

      if (error) {
        console.error('Supabase error fetching candidates:', error)
        return { data: [], error }
      }

      // Debug: Log the actual status values from database
      console.log('Candidates from database:', data?.map(c => ({ name: c.name, status: c.status })))

      return { data: data || [], error: null }
    } catch (error) {
      console.error('Exception fetching candidates:', error)
      return { data: [], error: error instanceof Error ? error : new Error('Unknown error') }
    }
  }

  /**
   * Update candidate status
   * Optimized with proper error handling
   */
  static async updateCandidateStatus(candidateId: string, status: 'Processed' | 'Pending') {
    try {
      if (!candidateId || !status) {
        return { data: null, error: new Error('Invalid parameters') }
      }

      const { data, error } = await supabase
        .from('candidates')
        .update({ status })
        .eq('id', candidateId)

      if (error) {
        console.error('Supabase error updating candidate status:', error)
        return { data: null, error }
      }

      return { data, error: null }
    } catch (error) {
      console.error('Exception updating candidate status:', error)
      return { data: null, error: error instanceof Error ? error : new Error('Unknown error') }
    }
  }
}

