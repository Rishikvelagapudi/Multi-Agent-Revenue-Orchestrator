'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import apiClient from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Icons } from '@/components/ui/icons'

export default function WorkbenchPage() {
  const [forms, setForms] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [resolving, setResolving] = useState<string | null>(null)

  const fetchForms = async () => {
    try {
      const data = await fetch('/api/supervity/forms').then(r => r.json())
      if (data.forms) {
          setForms(data.forms)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchForms()
    const interval = setInterval(fetchForms, 5000)
    return () => clearInterval(interval)
  }, [])

  const resolveForm = async (formId: string, decision: string) => {
    setResolving(formId)
    try {
      await fetch(`/api/supervity/forms/${formId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, comments: "Resolved by Human Manager via Command Center" })
      })
      
      // Remove from list optimistically
      setForms(prev => prev.filter(f => f.id !== formId))
    } catch (err) {
      console.error(err)
    } finally {
      setResolving(null)
    }
  }

  return (
    <motion.div className='space-y-8 bg-black min-h-[80vh] p-8 rounded-3xl text-white shadow-2xl border border-white/5' initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className='text-4xl font-extrabold tracking-tight text-white flex items-center gap-3'>
            <Icons.shield className="text-red-500 h-10 w-10" />
            AI Exception Workbench
          </h1>
          <p className='mt-2 text-lg text-gray-400'>
            Human-in-the-loop exception handling and policy override via Supervity.
          </p>
        </div>
        <div className="text-right">
            <div className="inline-block px-4 py-2 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 font-mono text-sm">
                {forms.length} Action(s) Required
            </div>
        </div>
      </div>

      <div className='grid gap-6'>
        {isLoading ? (
          <div className="text-center py-12 text-gray-500 font-mono">Loading exceptions...</div>
        ) : forms.length === 0 ? (
          <Card className="border border-white/10 bg-white/5 border-dashed">
            <CardContent className="py-16 text-center text-gray-500">
                <Icons.checkCircle className="mx-auto h-12 w-12 text-emerald-500 mb-4 opacity-50" />
                <p className="text-xl">Zero Pending Exceptions.</p>
                <p className="text-sm mt-2">All autonomous workflows are running perfectly.</p>
            </CardContent>
          </Card>
        ) : (
          forms.map((form: any) => (
            <motion.div key={form.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="border border-red-500/30 bg-gradient-to-r from-red-950/20 to-black overflow-hidden relative">
                <div className="absolute top-0 left-0 w-1 h-full bg-red-500"></div>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-white text-xl flex items-center gap-2">
                            <Icons.alertTriangle className="text-red-400 h-5 w-5" />
                            Execution Paused: {form.workflowStepName || 'Approval Gate'}
                        </CardTitle>
                        <CardDescription className="text-red-300/70 font-mono mt-2 flex gap-4">
                            <span>Form ID: {form.id}</span>
                            <span>WF Run ID: {form.workflowRunId}</span>
                            <span>Activity: {form.activityRunId}</span>
                        </CardDescription>
                    </div>
                    <span className="bg-red-900/50 text-red-200 border border-red-500/50 px-3 py-1 rounded text-sm uppercase font-mono">
                        {form.status}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                    <div className="bg-black/50 p-4 rounded-xl border border-white/5 mb-6">
                        <p className="text-red-400 font-medium mb-1">Workflow:</p>
                        <p className="text-white text-lg">{form.workflowName || 'Unnamed Workflow'}</p>
                        <p className="text-gray-400 text-sm mt-2">Created: {new Date(form.createdAt).toLocaleString()}</p>
                    </div>

                    <div className="flex gap-4 border-t border-white/10 pt-6">
                        <Button 
                            onClick={() => resolveForm(form.id, 'approve')} 
                            disabled={resolving === form.id}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-8"
                        >
                            {resolving === form.id ? 'Processing...' : 'Approve & Resume'}
                        </Button>
                        <Button 
                            onClick={() => resolveForm(form.id, 'reject')} 
                            disabled={resolving === form.id}
                            variant="outline" 
                            className="border-white/20 text-gray-300 hover:bg-white/10"
                        >
                            {resolving === form.id ? 'Processing...' : 'Reject'}
                        </Button>
                    </div>
                </CardContent>
              </Card>
            </motion.div>
          ))
        )}
      </div>
    </motion.div>
  )
}
