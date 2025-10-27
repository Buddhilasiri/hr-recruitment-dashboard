"use client"

import type React from "react"

import { useState, useCallback, memo } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { Briefcase } from "lucide-react"

const Home = memo(function Home() {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    jobTitle: "",
    jobDescription: "",
    googleDriveFolderName: "",
  })

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }, [])

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
  
    if (!formData.jobTitle.trim() || !formData.jobDescription.trim() || !formData.googleDriveFolderName.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
  
    setLoading(true);
  
    try {
      const response = await fetch("https://n8n.biot-innovations.com/webhook-test/process-cvs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jobTitle: formData.jobTitle,
          jobDescription: formData.jobDescription,
          folderName: formData.googleDriveFolderName, // 👈 note: n8n expects "folderName", not "googleDriveFolderName"
        }),
      });
  
      const result = await response.json();
  
      if (!response.ok) {
        throw new Error(result.message || "Failed to start processing");
      }
  
      if (result.ok && result.job_id) {
        toast({
          title: "Success!",
          description: "Job submitted. CV processing started.",
        });
        router.push(`/dashboard?jobId=${result.job_id}`);
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (error) {
      console.error("Submission error:", error);
      toast({
        title: "Submission Failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [formData, toast, router]);

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-slate-800 bg-slate-900 shadow-2xl">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-emerald-600 p-3 rounded-lg">
              <Briefcase className="w-6 h-6 text-white" />
            </div>
          </div>
          <CardTitle className="text-2xl text-slate-100">Job Submission</CardTitle>
          <CardDescription className="text-slate-400">Submit a new job opening for CV processing</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="jobTitle" className="block text-sm font-medium text-slate-200 mb-1">
                Job Title <span className="text-rose-500">*</span>
              </label>
              <Input
                id="jobTitle"
                name="jobTitle"
                placeholder="e.g., Senior Developer"
                value={formData.jobTitle}
                onChange={handleChange}
                className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500"
                required
              />
            </div>

            <div>
              <label htmlFor="jobDescription" className="block text-sm font-medium text-slate-200 mb-1">
                Job Description <span className="text-rose-500">*</span>
              </label>
              <Textarea
                id="jobDescription"
                name="jobDescription"
                placeholder="Enter job description..."
                rows={4}
                value={formData.jobDescription}
                onChange={handleChange}
                className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500"
                required
              />
            </div>

            <div>
              <label htmlFor="googleDriveFolderName" className="block text-sm font-medium text-slate-200 mb-1">
                Google Drive Folder Name <span className="text-rose-500">*</span>
              </label>
              <Input
                id="googleDriveFolderName"
                name="googleDriveFolderName"
                placeholder="e.g., Applicants_Senior_Dev_Oct2025"
                value={formData.googleDriveFolderName}
                onChange={handleChange}
                className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500"
                required
              />
            </div>

            <Button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
              disabled={loading}
            >
              {loading ? "Processing..." : "Start CV Processing"}
            </Button>
          </form>
      </CardContent>
    </Card>
  </main>
)
})

export default Home
